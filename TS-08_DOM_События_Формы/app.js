"use strict";
let products = [];
let nextId = 1;
function getRequiredElement(id, constructor) {
    const element = document.getElementById(id);
    if (!(element instanceof constructor)) {
        throw new Error(`Критическая ошибка: элемент #${id} не найден или имеет неверный тип.`);
    }
    return element;
}
document.addEventListener("DOMContentLoaded", () => {
    try {
        initApp();
    }
    catch (error) {
        console.error(error instanceof Error ? error.message : "Неизвестная ошибка инициализации");
    }
});
function initApp() {
    const form = getRequiredElement("product-form", HTMLFormElement);
    const nameInput = getRequiredElement("product-name", HTMLInputElement);
    const categorySelect = getRequiredElement("product-category", HTMLSelectElement);
    const priceInput = getRequiredElement("product-price", HTMLInputElement);
    const quantityInput = getRequiredElement("product-quantity", HTMLInputElement);
    const featuredCheckbox = getRequiredElement("product-featured", HTMLInputElement);
    const submitBtn = getRequiredElement("submit-btn", HTMLButtonElement);
    const errorBox = getRequiredElement("form-error", HTMLParagraphElement);
    const filterSelect = getRequiredElement("category-filter", HTMLSelectElement);
    const totalCountEl = getRequiredElement("total-count", HTMLElement);
    const totalCostEl = getRequiredElement("total-cost", HTMLElement);
    const productList = getRequiredElement("product-list", HTMLUListElement);
    function validateInputs() {
        const name = nameInput.value.trim();
        const category = categorySelect.value.trim();
        const price = Number(priceInput.value);
        const quantity = Number(quantityInput.value);
        const featured = featuredCheckbox.checked;
        if (name.length === 0) {
            return { valid: false, error: "Введите название товара." };
        }
        if (category.length === 0) {
            return { valid: false, error: "Выберите категорию." };
        }
        if (!Number.isFinite(price) || price <= 0) {
            return { valid: false, error: "Цена должна быть положительным числом." };
        }
        if (!Number.isInteger(quantity) || quantity <= 0) {
            return { valid: false, error: "Количество должно быть целым положительным числом." };
        }
        return {
            valid: true,
            error: "",
            data: { name, category, price, quantity, featured },
        };
    }
    function updateSubmitButtonState() {
        const validation = validateInputs();
        submitBtn.disabled = !validation.valid;
        if (validation.valid) {
            errorBox.textContent = "";
        }
    }
    form.addEventListener("input", updateSubmitButtonState);
    form.addEventListener("change", updateSubmitButtonState);
    form.addEventListener("submit", (event) => {
        event.preventDefault();
        const validation = validateInputs();
        if (!validation.valid || !validation.data) {
            errorBox.textContent = validation.error;
            return;
        }
        const newProduct = {
            id: nextId++,
            ...validation.data,
        };
        products.push(newProduct);
        form.reset();
        quantityInput.value = "1";
        errorBox.textContent = "";
        updateSubmitButtonState();
        nameInput.focus();
        render();
    });
    filterSelect.addEventListener("change", () => {
        render();
    });
    productList.addEventListener("click", (event) => {
        const target = event.target;
        if (!(target instanceof Element)) {
            return;
        }
        const deleteButton = target.closest(".delete-btn");
        if (!deleteButton) {
            return;
        }
        const listItem = deleteButton.closest(".product-item");
        if (!listItem || !listItem.dataset.id) {
            return;
        }
        const idToRemove = Number(listItem.dataset.id);
        if (!Number.isInteger(idToRemove)) {
            return;
        }
        products = products.filter((item) => item.id !== idToRemove);
        render();
    });
    function render() {
        const selectedCategory = filterSelect.value;
        const visibleProducts = selectedCategory === "all"
            ? products
            : products.filter((p) => p.category === selectedCategory);
        productList.replaceChildren();
        visibleProducts.forEach((product) => {
            const li = document.createElement("li");
            li.className = "product-item";
            li.dataset.id = String(product.id);
            if (product.featured) {
                li.classList.add("is-featured");
            }
            const infoDiv = document.createElement("div");
            infoDiv.className = "product-info";
            const headerDiv = document.createElement("div");
            headerDiv.className = "product-header";
            const titleSpan = document.createElement("span");
            titleSpan.className = "product-title";
            titleSpan.textContent = product.name;
            headerDiv.appendChild(titleSpan);
            if (product.featured) {
                const badge = document.createElement("span");
                badge.className = "badge-featured";
                badge.textContent = "Рекомендуем";
                headerDiv.appendChild(badge);
            }
            const metaDiv = document.createElement("div");
            metaDiv.className = "product-meta";
            const subtotal = product.price * product.quantity;
            metaDiv.textContent = `Категория: ${product.category} | Цена: ${product.price.toFixed(2)} ₽ × ${product.quantity} шт. = ${subtotal.toFixed(2)} ₽`;
            infoDiv.append(headerDiv, metaDiv);
            const deleteBtn = document.createElement("button");
            deleteBtn.type = "button";
            deleteBtn.className = "delete-btn";
            deleteBtn.textContent = "Удалить";
            li.append(infoDiv, deleteBtn);
            productList.appendChild(li);
        });
        const totalCost = products.reduce((sum, item) => sum + item.price * item.quantity, 0);
        totalCountEl.textContent = String(products.length);
        totalCostEl.textContent = `${totalCost.toFixed(2)} ₽`;
    }
    render();
}
