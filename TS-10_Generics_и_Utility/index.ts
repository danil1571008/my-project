interface Product {
  id: number;
  name: string;
  price: number;
  category: 'electronics' | 'clothing' | 'books';
  description?: string;
}

type ProductCard = Pick<Product, 'id' | 'name' | 'price'>;

type ProductCreate = Omit<Product, 'id'>;

type ProductPatch = Partial<Pick<Product, 'name' | 'price' | 'description'>>;

const categoryLabels: Record<Product['category'], string> = {
  electronics: 'Электроника',
  clothing: 'Одежда',
  books: 'Книги',
};

function first<T>(items: T[]): T | undefined {
  return items[0];
}

function getProperty<T, K extends keyof T>(object: T, key: K): T[K] {
  return object[key];
}

interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

function paginate<T>(items: T[], page: number, pageSize: number): Page<T> {
  const startIndex = (page - 1) * pageSize;
  const paginatedItems = items.slice(startIndex, startIndex + pageSize);

  return {
    items: paginatedItems,
    total: items.length,
    page,
    pageSize,
  };
}

type Result<T, E = string> =
  | { ok: true; value: T }
  | { ok: false; error: E };

function isProduct(data: unknown): data is Product {
  if (typeof data !== 'object' || data === null) {
    return false;
  }

  const candidate = data as Record<string, unknown>;
  const validCategories = ['electronics', 'clothing', 'books'];

  return (
    typeof candidate.id === 'number' &&
    typeof candidate.name === 'string' &&
    typeof candidate.price === 'number' &&
    typeof candidate.category === 'string' &&
    validCategories.includes(candidate.category) &&
    (candidate.description === undefined || typeof candidate.description === 'string')
  );
}

function parseProduct(rawData: unknown): Result<Product> {
  if (isProduct(rawData)) {
    return { ok: true, value: rawData };
  }
  return { ok: false, error: 'Некорректная структура объекта Product' };
}

class Storage<T extends { id: number }> {
  private items: T[] = [];

  add(item: T): void {
    this.items.push(item);
  }

  getAll(): T[] {
    return [...this.items];
  }

  getById(id: number): T | undefined {
    return this.items.find((item) => item.id === id);
  }
}

const productStorage = new Storage<Product>();

function createProduct(dto: ProductCreate): Product {
  const newProduct: Product = {
    id: Date.now() + Math.floor(Math.random() * 1000),
    ...dto,
  };
  productStorage.add(newProduct);
  return newProduct;
}

type CreateProductParams = Parameters<typeof createProduct>;
type CreateProductResult = ReturnType<typeof createProduct>;

function updateProduct(product: Product, patch: ProductPatch): Product {
  return { ...product, ...patch };
}

function toProductCard(product: Product): ProductCard {
  return {
    id: product.id,
    name: product.name,
    price: product.price,
  };
}

const newProductData: CreateProductParams[0] = {
  name: 'Беспроводные наушники',
  price: 5990,
  category: 'electronics',
  description: 'Шумоподавление и 30 часов работы',
};

const item1: CreateProductResult = createProduct(newProductData);
const item2 = createProduct({ name: 'Худи оверсайз', price: 3490, category: 'clothing' });
const item3 = createProduct({ name: 'Чистый код', price: 1800, category: 'books' });

console.log('--- Все товары в хранилище ---');
productStorage.getAll().forEach((p) => {
  console.log(`[${categoryLabels[p.category]}] ${p.name} — ${p.price} ₽`);
});

const firstItem = first(productStorage.getAll());
if (firstItem) {
  const title = getProperty(firstItem, 'name');
  const price = getProperty(firstItem, 'price');
  console.log(`\nПервый товар: ${title}, цена: ${price} ₽`);
}

const updatedItem1 = updateProduct(item1, { price: 4990 });
const card: ProductCard = toProductCard(updatedItem1);
console.log('\nКарточка обновлённого товара:', card);

const firstPage: Page<Product> = paginate(productStorage.getAll(), 1, 2);
console.log(`\nСтраница ${firstPage.page} (показано ${firstPage.items.length} из ${firstPage.total}):`, firstPage.items);

const validExternalData: unknown = { id: 99, name: 'Клавиатура', price: 4500, category: 'electronics' };
const invalidExternalData: unknown = { id: '99', name: 'Битый товар' };

console.log('\nПроверка валидных данных:', parseProduct(validExternalData));
console.log('Проверка невалидных данных:', parseProduct(invalidExternalData));

const app = document.getElementById('app');
if (app) {
  const itemsHtml = productStorage
    .getAll()
    .map(
      (p) =>
        `<div style="margin-bottom: 12px; padding: 8px; border: 1px solid #ccc; border-radius: 6px;">
          <strong>[${categoryLabels[p.category]}] ${p.name}</strong> — ${p.price} ₽
          ${p.description ? `<br><small>${p.description}</small>` : ''}
        </div>`
    )
    .join('');

  app.innerHTML = `
    <h2>Список товаров (${firstPage.total} шт.)</h2>
    ${itemsHtml}
    <hr>
    <p><strong>Первый товар:</strong> ${firstItem ? getProperty(firstItem, 'name') : 'нет'}</p>
    <p><strong>Карточка обновлённого товара:</strong> ${card.name} — ${card.price} ₽</p>
    <p><strong>Проверка валидных данных:</strong> ${parseProduct(validExternalData).ok ? 'Успешно' : 'Ошибка'}</p>
    <p><strong>Проверка невалидных данных:</strong> ${parseProduct(invalidExternalData).ok ? 'Успешно' : 'Ошибка'}</p>
  `;
}
