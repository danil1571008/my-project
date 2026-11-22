interface Product {
  id: number;
  title: string;
  price: number;
}

type CatalogState =
  | { status: "idle" }
  | { status: "loading"; startedAt: number }
  | { status: "success"; products: Product[]; loadedAt: number }
  | { status: "empty"; loadedAt: number }
  | { status: "error"; message: string; retryable: boolean };

function getStateMessage(state: CatalogState): string {
  switch (state.status) {
    case "idle":
      return "Ожидание загрузки";
    case "loading":
      return `Загрузка начата: ${state.startedAt}`;
    case "success": {
      const total = state.products.reduce((s, p) => s + p.price, 0);
      return `Товаров: ${state.products.length}, сумма: ${total}, загружено: ${state.loadedAt}`;
    }
    case "empty":
      return `Каталог пуст, загружено: ${state.loadedAt}`;
    case "error":
      return `Ошибка: ${state.message}, повтор: ${state.retryable ? "да" : "нет"}`;
    default: {
      const _: never = state;
      return _;
    }
  }
}

const products: Product[] = [
  { id: 1, title: "Ноутбук", price: 80000 },
  { id: 2, title: "Мышь", price: 1500 },
];

const states: CatalogState[] = [
  { status: "idle" },
  { status: "loading", startedAt: Date.now() },
  { status: "success", products, loadedAt: Date.now() },
  { status: "empty", loadedAt: Date.now() },
  { status: "error", message: "Сеть недоступна", retryable: true },
];

for (const s of states) {
  console.log(getStateMessage(s));
}

function describeValue(value: string | number): string {
  if (typeof value === "string") {
    return `Строка длиной ${value.length}: "${value.toUpperCase()}"`;
  }
  return `Число, квадрат: ${value * value}`;
}

console.log(describeValue("каталог"));
console.log(describeValue(7));

type TextBlock = { kind: "text"; content: string };
type ImageBlock = { kind: "image"; url: string; width: number };
type Block = TextBlock | ImageBlock;

function renderBlock(block: Block): string {
  if ("content" in block) {
    return `Текст: ${block.content}`;
  }
  return `Картинка ${block.width}px: ${block.url}`;
}

const blocks: Block[] = [
  { kind: "text", content: "Привет" },
  { kind: "image", url: "/logo.png", width: 200 },
];
for (const b of blocks) console.log(renderBlock(b));

interface SearchParams {
  query: string;
  limit?: number;
}

function runSearch(input: string | SearchParams): string {
  if (typeof input === "string") {
    return `Поиск по строке: ${input}`;
  }
  return `Поиск: ${input.query}, лимит: ${input.limit ?? 10}`;
}

console.log(runSearch("телефон"));
console.log(runSearch({ query: "ноутбук", limit: 5 }));

function isProduct(value: unknown): value is Product {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    "title" in value &&
    "price" in value &&
    typeof (value as Product).id === "number" &&
    typeof (value as Product).title === "string" &&
    typeof (value as Product).price === "number"
  );
}

const candidates: unknown[] = [
  { id: 3, title: "Клавиатура", price: 3000 },
  { id: "4", title: "Монитор", price: 20000 },
  "не товар",
];
for (const c of candidates) {
  console.log(isProduct(c) ? `Товар: ${c.title}` : "Не товар");
}

type CatalogEntry = { id: number; title: string; price: number };
type Discounted = CatalogEntry & { discount: number };
type Featured = CatalogEntry & { featuredUntil: number };

const discounted: Discounted = { id: 5, title: "Наушники", price: 5000, discount: 0.1 };
const featured: Featured = { id: 6, title: "Планшет", price: 30000, featuredUntil: Date.now() + 86400000 };

function priceWithDiscount(item: Discounted): number {
  return item.price * (1 - item.discount);
}
console.log(priceWithDiscount(discounted), featured.title);

const loadingState: CatalogState = { status: "loading", startedAt: Date.now() };
console.log(loadingState.status);

const successState: CatalogState = { status: "success", products, loadedAt: Date.now() };
console.log(successState.status);

const errorState: CatalogState = { status: "error", message: "Таймаут", retryable: false };
console.log(errorState.status);