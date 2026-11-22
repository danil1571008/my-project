interface Product {
  readonly id: number;
  name: string;
  price: number;
  stock: number;
  category?: string;
}

interface ProductCatalogContract {
  getAll(): Product[];
  getById(id: number): Product | undefined;
  add(product: Product): boolean;
  updatePrice(id: number, price: number): boolean;
  remove(id: number): boolean;
}

interface CatalogLogger {
  log(message: string): void;
}

class ConsoleCatalogLogger implements CatalogLogger {
  log(message: string): void {
    console.log(`[Catalog]: ${message}`);
  }
}

class ProductCatalog implements ProductCatalogContract {
  private products: Product[] = [];
  protected logger?: CatalogLogger;

  constructor(initialProducts: Product[] = [], logger?: CatalogLogger) {
    this.logger = logger;
    for (const item of initialProducts) {
      this.add(item);
    }
  }

  static isValidPrice(price: number): boolean {
    return Number.isFinite(price) && price >= 0;
  }

  static isValidName(name: string): boolean {
    return typeof name === 'string' && name.trim().length > 0;
  }

  getAll(): Product[] {
    return this.products.map(product => ({ ...product }));
  }

  getById(id: number): Product | undefined {
    const found = this.products.find(product => product.id === id);
    return found ? { ...found } : undefined;
  }

  add(product: Product): boolean {
    if (!Number.isInteger(product.id) || product.id <= 0) {
      this.logger?.log(`Отклонено добавление: некорректный id (${product.id}).`);
      return false;
    }

    if (this.products.some(item => item.id === product.id)) {
      this.logger?.log(`Отклонено добавление: товар с id ${product.id} уже существует.`);
      return false;
    }

    if (!ProductCatalog.isValidName(product.name)) {
      this.logger?.log(`Отклонено добавление (id ${product.id}): пустое название.`);
      return false;
    }

    if (!ProductCatalog.isValidPrice(product.price)) {
      this.logger?.log(`Отклонено добавление (id ${product.id}): некорректная цена (${product.price}).`);
      return false;
    }

    if (!Number.isInteger(product.stock) || product.stock < 0) {
      this.logger?.log(`Отклонено добавление (id ${product.id}): некорректный остаток (${product.stock}).`);
      return false;
    }

    const cleanCopy: Product = {
      id: product.id,
      name: product.name.trim(),
      price: product.price,
      stock: product.stock,
      ...(product.category !== undefined ? { category: product.category } : {})
    };

    this.products.push(cleanCopy);
    this.logger?.log(`Добавлен товар "${cleanCopy.name}" (id: ${cleanCopy.id}).`);
    return true;
  }

  updatePrice(id: number, price: number): boolean {
    if (!ProductCatalog.isValidPrice(price)) {
      this.logger?.log(`Ошибка изменения цены (id ${id}): недопустимая цена (${price}).`);
      return false;
    }

    const found = this.products.find(product => product.id === id);
    if (!found) {
      this.logger?.log(`Ошибка изменения цены: товар с id ${id} не найден.`);
      return false;
    }

    found.price = price;
    this.logger?.log(`Цена товара id ${id} обновлена на ${price}.`);
    return true;
  }

  remove(id: number): boolean {
    const index = this.products.findIndex(product => product.id === id);
    if (index === -1) {
      this.logger?.log(`Ошибка удаления: товар с id ${id} не найден.`);
      return false;
    }

    this.products.splice(index, 1);
    this.logger?.log(`Удалён товар с id ${id}.`);
    return true;
  }

  getDisplayPrice(id: number): number | undefined {
    const found = this.products.find(product => product.id === id);
    return found ? found.price : undefined;
  }
}

class DiscountedProductCatalog extends ProductCatalog {
  private discountPercent: number;

  constructor(initialProducts: Product[] = [], discountPercent: number = 0, logger?: CatalogLogger) {
    super(initialProducts, logger);
    this.discountPercent = Math.min(100, Math.max(0, discountPercent));
  }

  override getDisplayPrice(id: number): number | undefined {
    const basePrice = super.getDisplayPrice(id);
    if (basePrice === undefined) {
      return undefined;
    }
    const discounted = basePrice * (1 - this.discountPercent / 100);
    return Number(discounted.toFixed(2));
  }
}

abstract class CatalogExporter {
  protected catalog: ProductCatalogContract;

  constructor(catalog: ProductCatalogContract) {
    this.catalog = catalog;
  }

  abstract export(): string;
}

class JsonCatalogExporter extends CatalogExporter {
  export(): string {
    return JSON.stringify(this.catalog.getAll(), null, 2);
  }
}

const logger = new ConsoleCatalogLogger();

const initialItems: Product[] = [
  { id: 1, name: '  Клавиатура  ', price: 5000, stock: 10, category: 'Периферия' },
  { id: 2, name: 'Мышь беспроводная', price: 2500, stock: 25 }
];

const catalog = new ProductCatalog(initialItems, logger);

console.log('Валидация цены 1500:', ProductCatalog.isValidPrice(1500));
console.log('Валидация цены -10:', ProductCatalog.isValidPrice(-10));
console.log('Валидация цены NaN:', ProductCatalog.isValidPrice(NaN));

console.log('Добавление нового товара (id 3):', catalog.add({ id: 3, name: 'Монитор', price: 20000, stock: 5 }));
console.log('Повторное добавление (id 3):', catalog.add({ id: 3, name: 'Дубль', price: 1000, stock: 1 }));
console.log('Добавление с пустым именем:', catalog.add({ id: 4, name: '   ', price: 1000, stock: 1 }));

console.log('Поиск id 2:', catalog.getById(2));
console.log('Поиск id 999:', catalog.getById(999));

const externalCopy = catalog.getById(1);
if (externalCopy) {
  externalCopy.price = 1;
}
console.log('Цена id 1 после попытки мутации копии:', catalog.getById(1)?.price);

console.log('Обновление цены id 2 на 2700:', catalog.updatePrice(2, 2700));
console.log('Обновление цены id 2 на -500:', catalog.updatePrice(2, -500));
console.log('Обновление цены id 2 на NaN:', catalog.updatePrice(2, NaN));
console.log('Обновление цены несуществующего id 999:', catalog.updatePrice(999, 1000));

console.log('Удаление id 1:', catalog.remove(1));
console.log('Повторное удаление id 1:', catalog.remove(1));

const discountCatalog = new DiscountedProductCatalog(catalog.getAll(), 15, logger);
console.log('Обычная цена id 3:', catalog.getDisplayPrice(3));
console.log('Цена id 3 со скидкой 15%:', discountCatalog.getDisplayPrice(3));
console.log('Цена отсутствующего id 999 со скидкой:', discountCatalog.getDisplayPrice(999));

const exporter = new JsonCatalogExporter(discountCatalog);
console.log('Экспорт в JSON:\n' + exporter.export());
