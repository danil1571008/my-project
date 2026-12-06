"use strict";
const categoryLabels = {
    electronics: 'Электроника',
    clothing: 'Одежда',
    books: 'Книги',
};
function first(items) {
    return items[0];
}
function getProperty(object, key) {
    return object[key];
}
function paginate(items, page, pageSize) {
    const startIndex = (page - 1) * pageSize;
    const paginatedItems = items.slice(startIndex, startIndex + pageSize);
    return {
        items: paginatedItems,
        total: items.length,
        page,
        pageSize,
    };
}
function isProduct(data) {
    if (typeof data !== 'object' || data === null) {
        return false;
    }
    const candidate = data;
    const validCategories = ['electronics', 'clothing', 'books'];
    return (typeof candidate.id === 'number' &&
        typeof candidate.name === 'string' &&
        typeof candidate.price === 'number' &&
        typeof candidate.category === 'string' &&
        validCategories.includes(candidate.category) &&
        (candidate.description === undefined || typeof candidate.description === 'string'));
}
function parseProduct(rawData) {
    if (isProduct(rawData)) {
        return { ok: true, value: rawData };
    }
    return { ok: false, error: 'Некорректная структура объекта Product' };
}
class Storage {
    constructor() {
        this.items = [];
    }
    add(item) {
        this.items.push(item);
    }
    getAll() {
        return [...this.items];
    }
    getById(id) {
        return this.items.find((item) => item.id === id);
    }
}
const productStorage = new Storage();
function createProduct(dto) {
    const newProduct = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        ...dto,
    };
    productStorage.add(newProduct);
    return newProduct;
}
function updateProduct(product, patch) {
    return { ...product, ...patch };
}
function toProductCard(product) {
    return {
        id: product.id,
        name: product.name,
        price: product.price,
    };
}
const newProductData = {
    name: 'Беспроводные наушники',
    price: 5990,
    category: 'electronics',
    description: 'Шумоподавление и 30 часов работы',
};
const item1 = createProduct(newProductData);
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
const card = toProductCard(updatedItem1);
console.log('\nКарточка обновлённого товара:', card);
const firstPage = paginate(productStorage.getAll(), 1, 2);
console.log(`\nСтраница ${firstPage.page} (показано ${firstPage.items.length} из ${firstPage.total}):`, firstPage.items);
const validExternalData = { id: 99, name: 'Клавиатура', price: 4500, category: 'electronics' };
const invalidExternalData = { id: '99', name: 'Битый товар' };
console.log('\nПроверка валидных данных:', parseProduct(validExternalData));
console.log('Проверка невалидных данных:', parseProduct(invalidExternalData));
const app = document.getElementById('app');
if (app) {
    const itemsHtml = productStorage
        .getAll()
        .map((p) => `<div style="margin-bottom: 12px; padding: 8px; border: 1px solid #ccc; border-radius: 6px;">
          <strong>[${categoryLabels[p.category]}] ${p.name}</strong> — ${p.price} ₽
          ${p.description ? `<br><small>${p.description}</small>` : ''}
        </div>`)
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
