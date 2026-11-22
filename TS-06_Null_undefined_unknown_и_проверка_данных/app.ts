interface Product {
  id: number;
  name: string;
  price: number;
  available: boolean;
  category?: string;
}

interface StoragePayload {
  version: number;
  products: Product[];
}

const STORAGE_KEY = 'safe_product_catalog';
const CURRENT_STORAGE_VERSION = 1;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateProductItem(item: unknown): string[] {
  const errors: string[] = [];

  if (!isRecord(item)) {
    return ['запись не является объектом'];
  }

  if (typeof item.id !== 'number' || !Number.isInteger(item.id) || item.id <= 0) {
    errors.push('id должен быть положительным целым числом');
  }

  if (typeof item.name !== 'string' || item.name.trim().length === 0) {
    errors.push('name должен быть непустой строкой');
  }

  if (typeof item.price !== 'number' || !Number.isFinite(item.price) || item.price < 0) {
    errors.push('price должен быть конечным неотрицательным числом');
  }

  if (typeof item.available !== 'boolean') {
    errors.push('available должен быть булевым значением (true/false)');
  }

  if (item.category !== undefined && typeof item.category !== 'string') {
    errors.push('category, если указана, должна быть строкой');
  }

  return errors;
}

function isProduct(value: unknown): value is Product {
  return validateProductItem(value).length === 0;
}

function validateProductList(data: unknown): { ok: true; products: Product[] } | { ok: false; errors: string[] } {
  if (!Array.isArray(data)) {
    return { ok: false, errors: ['Корневой элемент JSON должен быть массивом товаров.'] };
  }

  const errors: string[] = [];
  const validProducts: Product[] = [];
  const seenIds = new Set<number>();

  data.forEach((item, index) => {
    const itemErrors = validateProductItem(item);

    if (itemErrors.length > 0) {
      errors.push(`Запись №${index + 1}: ${itemErrors.join('; ')}.`);
      return;
    }

    if (isProduct(item)) {
      if (seenIds.has(item.id)) {
        errors.push(`Запись №${index + 1}: дублирующийся id (${item.id}).`);
      } else {
        seenIds.add(item.id);
        const cleanProduct: Product = {
          id: item.id,
          name: item.name.trim(),
          price: item.price,
          available: item.available,
          ...(item.category !== undefined ? { category: item.category } : {})
        };
        validProducts.push(cleanProduct);
      }
    }
  });

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, products: validProducts };
}

function saveToStorage(products: Product[]): { ok: true } | { ok: false; error: string } {
  try {
    const payload: StoragePayload = {
      version: CURRENT_STORAGE_VERSION,
      products,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Неизвестная ошибка хранилища';
    return { ok: false, error: `Не удалось сохранить в localStorage: ${message}` };
  }
}

function loadFromStorage(): { ok: true; products: Product[] } | { ok: false; error: string } {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === null) {
    return { ok: true, products: [] };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'Данные в localStorage повреждены (невалидный JSON). Нажмите кнопку сброса.' };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: 'Неверная структура обёртки в localStorage.' };
  }

  if (parsed.version !== CURRENT_STORAGE_VERSION) {
    return {
      ok: false,
      error: `Несовместимая версия хранилища (ожидалась v${CURRENT_STORAGE_VERSION}, получена v${String(parsed.version)}). Выполните сброс.`,
    };
  }

  const validation = validateProductList(parsed.products);
  if (!validation.ok) {
    return {
      ok: false,
      error: `Данные в localStorage не прошли проверку: ${validation.errors.join(' ')}`,
    };
  }

  return { ok: true, products: validation.products };
}

const jsonInput = document.getElementById('json-input') as HTMLTextAreaElement;
const btnImport = document.getElementById('btn-import') as HTMLButtonElement;
const btnReset = document.getElementById('btn-reset') as HTMLButtonElement;
const statusBox = document.getElementById('status-box') as HTMLDivElement;
const catalogBody = document.getElementById('catalog-body') as HTMLTableSectionElement;
const countSpan = document.getElementById('count') as HTMLSpanElement;
const presetsContainer = document.getElementById('presets') as HTMLDivElement;

function showStatus(type: 'success' | 'error', title: string, details: string[] = []): void {
  statusBox.className = `status ${type}`;
  statusBox.replaceChildren();

  const titleEl = document.createElement('strong');
  titleEl.textContent = title;
  statusBox.appendChild(titleEl);

  if (details.length > 0) {
    const ul = document.createElement('ul');
    for (const msg of details) {
      const li = document.createElement('li');
      li.textContent = msg;
      ul.appendChild(li);
    }
    statusBox.appendChild(ul);
  }
}

function renderCatalog(products: Product[]): void {
  catalogBody.replaceChildren();
  countSpan.textContent = String(products.length);

  for (const product of products) {
    const tr = document.createElement('tr');

    const tdId = document.createElement('td');
    tdId.textContent = String(product.id);

    const tdName = document.createElement('td');
    tdName.textContent = product.name;

    const tdCategory = document.createElement('td');
    tdCategory.textContent = product.category ?? '—';

    const tdPrice = document.createElement('td');
    tdPrice.textContent = `${product.price.toFixed(2)} ₽`;

    const tdAvailable = document.createElement('td');
    tdAvailable.textContent = product.available ? 'В наличии' : 'Нет в наличии';

    tr.append(tdId, tdName, tdCategory, tdPrice, tdAvailable);
    catalogBody.appendChild(tr);
  }
}

const TEST_PRESETS: Record<string, string> = {
  'Корректный список': JSON.stringify([
    { id: 1, name: 'Механическая клавиатура', price: 8500, available: true, category: 'Периферия' },
    { id: 2, name: 'Монитор 27"', price: 24990.5, available: false },
    { id: 3, name: '<script>alert("XSS")</script> Мышь', price: 0, available: true, category: '<b>Тест</b>' }
  ], null, 2),
  'Пустой массив': '[]',
  'Неправильный JSON': '[{"id": 1, "name": "Ошибка синтаксиса", }',
  'Неверные типы полей': JSON.stringify([
    { id: 1.5, name: '   ', price: '1000', available: 'yes', category: 123 }
  ], null, 2),
  'Отрицательная цена': JSON.stringify([
    { id: 10, name: 'Товар со скидкой', price: -500, available: true }
  ], null, 2),
  'Повторяющийся ID': JSON.stringify([
    { id: 5, name: 'Товар А', price: 100, available: true },
    { id: 5, name: 'Товар Б', price: 200, available: false }
  ], null, 2)
};

function initPresets(): void {
  for (const [label, content] of Object.entries(TEST_PRESETS)) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = label;
    btn.addEventListener('click', () => {
      jsonInput.value = content;
    });
    presetsContainer.appendChild(btn);
  }
}

btnImport.addEventListener('click', () => {
  const rawText = jsonInput.value;

  let parsedData: unknown;
  try {
    parsedData = JSON.parse(rawText);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'неизвестная ошибка';
    showStatus('error', `Ошибка синтаксиса JSON: ${msg}`);
    return;
  }

  const validation = validateProductList(parsedData);
  if (!validation.ok) {
    showStatus('error', 'Импорт отклонён. Обнаружены ошибки в данных:', validation.errors);
    return;
  }

  const saveResult = saveToStorage(validation.products);
  if (!saveResult.ok) {
    showStatus('error', saveResult.error);
    return;
  }

  renderCatalog(validation.products);
  showStatus('success', `Успешно импортировано и сохранено товаров: ${validation.products.length}.`);
});

btnReset.addEventListener('click', () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
  }
  jsonInput.value = '';
  renderCatalog([]);
  showStatus('success', 'Хранилище сброшено, каталог очищен.');
});

document.addEventListener('DOMContentLoaded', () => {
  initPresets();

  const loadResult = loadFromStorage();
  if (!loadResult.ok) {
    renderCatalog([]);
    showStatus('error', loadResult.error);
    return;
  }

  renderCatalog(loadResult.products);
  if (loadResult.products.length > 0) {
    showStatus('success', `Восстановлено товаров из localStorage: ${loadResult.products.length}.`);
  }
});
