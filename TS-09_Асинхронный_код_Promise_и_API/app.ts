interface ApiTask {
  userId: number;
  id: number;
  title: string;
  completed: boolean;
}

type LoadState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; data: ApiTask[] }
  | { status: "error"; message: string };

type FilterMode = "all" | "completed" | "pending";

const API_URL = "https://jsonplaceholder.typicode.com/todos?_limit=10";

let state: LoadState = { status: "idle" };
let currentAbortController: AbortController | null = null;

function isApiTask(value: unknown): value is ApiTask {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const record = value as Record<string, unknown>;

  return (
    typeof record.userId === "number" &&
    Number.isFinite(record.userId) &&
    typeof record.id === "number" &&
    Number.isFinite(record.id) &&
    typeof record.title === "string" &&
    typeof record.completed === "boolean"
  );
}

function validateTaskList(raw: unknown): ApiTask[] {
  if (!Array.isArray(raw)) {
    throw new Error("Неверная структура данных: сервер вернул не массив.");
  }

  const validTasks: ApiTask[] = [];
  for (const item of raw) {
    if (!isApiTask(item)) {
      throw new Error("Неверная структура данных: одна из задач имеет некорректные поля.");
    }
    validTasks.push(item);
  }

  return validTasks;
}

async function loadTasks(signal?: AbortSignal): Promise<ApiTask[]> {
  let response: Response;

  try {
    response = await fetch(API_URL, { signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new Error("Сетевая ошибка: не удалось подключиться к серверу.");
  }

  if (!response.ok) {
    throw new Error(`Ошибка сервера: HTTP ${response.status} (${response.statusText || "ошибка запроса"}).`);
  }

  let rawData: unknown;
  try {
    rawData = await response.json();
  } catch {
    throw new Error("Ошибка данных: не удалось разобрать JSON из ответа сервера.");
  }

  return validateTaskList(rawData);
}

function getRequiredElement<T extends HTMLElement>(
  id: string,
  constructor: new () => T
): T {
  const element = document.getElementById(id);
  if (!(element instanceof constructor)) {
    throw new Error(`Элемент #${id} не найден в DOM.`);
  }
  return element;
}

document.addEventListener("DOMContentLoaded", () => {
  const loadBtn = getRequiredElement("load-btn", HTMLButtonElement);
  const cancelBtn = getRequiredElement("cancel-btn", HTMLButtonElement);
  const filterSelect = getRequiredElement("status-filter", HTMLSelectElement);
  const statusBox = getRequiredElement("status-box", HTMLDivElement);
  const taskList = getRequiredElement("task-list", HTMLUListElement);

  function setState(newState: LoadState): void {
    state = newState;
    render();
  }

  function getFilteredTasks(tasks: ApiTask[]): ApiTask[] {
    const mode = filterSelect.value as FilterMode;
    if (mode === "completed") {
      return tasks.filter((task) => task.completed);
    }
    if (mode === "pending") {
      return tasks.filter((task) => !task.completed);
    }
    return tasks;
  }

  function render(): void {
    statusBox.className = "status-box";
    taskList.replaceChildren();

    if (state.status === "idle") {
      loadBtn.disabled = false;
      cancelBtn.disabled = true;
      statusBox.textContent = "Нажмите «Загрузить задачи» для получения данных.";
      return;
    }

    if (state.status === "loading") {
      loadBtn.disabled = true;
      cancelBtn.disabled = false;
      statusBox.classList.add("is-loading");
      statusBox.textContent = "Загрузка задач из API...";
      return;
    }

    if (state.status === "error") {
      loadBtn.disabled = false;
      loadBtn.textContent = "Повторить загрузку";
      cancelBtn.disabled = true;
      statusBox.classList.add("is-error");
      statusBox.textContent = state.message;
      return;
    }

    loadBtn.disabled = false;
    loadBtn.textContent = "Обновить список";
    cancelBtn.disabled = true;
    statusBox.classList.add("is-success");

    if (state.data.length === 0) {
      statusBox.textContent = "Сервер вернул пустой список задач.";
      return;
    }

    const visibleTasks = getFilteredTasks(state.data);
    statusBox.textContent = `Загружено задач: ${state.data.length} (показано: ${visibleTasks.length}).`;

    if (visibleTasks.length === 0) {
      const emptyLi = document.createElement("li");
      emptyLi.className = "task-item";
      emptyLi.textContent = "Нет задач, подходящих под выбранный фильтр.";
      taskList.appendChild(emptyLi);
      return;
    }

    for (const task of visibleTasks) {
      const li = document.createElement("li");
      li.className = "task-item";
      if (task.completed) {
        li.classList.add("is-completed");
      }

      const titleSpan = document.createElement("span");
      titleSpan.className = "task-title";
      titleSpan.textContent = `#${task.id}. ${task.title}`;

      const badge = document.createElement("span");
      badge.className = task.completed ? "task-badge badge-done" : "task-badge badge-todo";
      badge.textContent = task.completed ? "Выполнено" : "В работе";

      li.append(titleSpan, badge);
      taskList.appendChild(li);
    }
  }

  async function handleLoad(): Promise<void> {
    if (currentAbortController) {
      currentAbortController.abort();
    }

    const controller = new AbortController();
    currentAbortController = controller;

    setState({ status: "loading" });

    try {
      const tasks = await loadTasks(controller.signal);
      setState({ status: "success", data: tasks });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        setState({ status: "error", message: "Загрузка была отменена пользователем." });
        return;
      }

      const message = error instanceof Error ? error.message : "Неизвестная ошибка при загрузке.";
      setState({ status: "error", message });
    } finally {
      if (currentAbortController === controller) {
        currentAbortController = null;
      }
    }
  }

  loadBtn.addEventListener("click", () => {
    void handleLoad();
  });

  cancelBtn.addEventListener("click", () => {
    if (currentAbortController) {
      currentAbortController.abort();
    }
  });

  filterSelect.addEventListener("change", () => {
    if (state.status === "success") {
      render();
    }
  });

  render();
});
