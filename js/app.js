// ==================== ДАННЫЕ МЕНЮ ====================
const menuData = [
    { 
        id: 1, name: "Тирамису классический", desc: "Нежный десерт с маскарпоне и кофе", 
        baseTime: 9, price: 350, category: "dessert", 
        image: "images/dishes/tiramisu.jpg",
        icon: "images/icons/dessert.svg"
    },
    { 
        id: 2, name: "Лимонный тарт", desc: "Хрустящее тесто, лимонный курд", 
        baseTime: 7, price: 290, category: "dessert", 
        image: "images/dishes/lemon-tart.jpg",
        icon: "images/icons/dessert.svg"
    },
    { 
        id: 3, name: "Брауни с орехами", desc: "Шоколадный брауни, тает во рту", 
        baseTime: 8, price: 270, category: "dessert", 
        image: "images/dishes/brownie.jpg",
        icon: "images/icons/dessert.svg"
    },
    { 
        id: 4, name: "Панна котта с ягодным соусом", desc: "Нежная итальянская классика", 
        baseTime: 6, price: 310, category: "dessert", 
        image: "images/dishes/panna-cotta.jpg",
        icon: "images/icons/dessert.svg"
    },
    { 
        id: 5, name: "Вафельный рожок с мороженым", desc: "Пломбир, шоколадная крошка", 
        baseTime: 2, price: 180, category: "icecream", 
        image: "images/dishes/ice-cream.jpg",
        icon: "images/icons/icecream.svg"
    },
    { 
        id: 6, name: "Клубничный чизкейк", desc: "Без выпечки, нежная текстура", 
        baseTime: 5, price: 330, category: "dessert", 
        image: "images/dishes/cheesecake.jpg",
        icon: "images/icons/dessert.svg"
    },
    { 
        id: 7, name: "Фреш апельсин-манго", desc: "Свежевыжатый, со льдом", 
        baseTime: 3, price: 220, category: "drink", 
        image: "images/dishes/fresh.jpg",
        icon: "images/icons/drink.svg"
    },
    { 
        id: 8, name: "Домашний лимонад", desc: "Мята, лайм, сироп бузины", 
        baseTime: 2, price: 190, category: "drink", 
        image: "images/dishes/lemonade.jpg",
        icon: "images/icons/drink.svg"
    },
    { 
        id: 9, name: "Горячий шоколад", desc: "Из бельгийского шоколада", 
        baseTime: 4, price: 240, category: "drink", 
        image: "images/dishes/hot-chocolate.jpg",
        icon: "images/icons/drink.svg"
    },
    { 
        id: 10, name: "Макарунс ассорти", desc: "3 шт: ваниль, фисташка, малина", 
        baseTime: 6, price: 320, category: "dessert", 
        image: "images/dishes/macaron.jpg",
        icon: "images/icons/dessert.svg"
    }
];

let cart = [];
let currentCity = "spb";
let currentCategory = "all";

let menuGrid, cartItemsContainer, cartSummaryDiv, totalPriceSpan;
let prepareTimeSpan, itemCountSpan, orderBtn, clearCartBtn, modal, modalMessage, closeModalBtn;
let cartBadge, cartBadgeSticky, cartButton, cartButtonSticky;

const ADD_ICON_PATH = "images/icons/add.svg";
const TIME_ICON_PATH = "images/icons/time.svg";

// ==================== ФИЛЬТРАЦИЯ БЛЮД ПО КАТЕГОРИИ ====================
function getFilteredMenu() {
    if (currentCategory === "all") {
        return menuData;
    }
    return menuData.filter(item => item.category === currentCategory);
}

// ==================== РАСЧЁТ ВРЕМЕНИ ====================
function calculateRealisticTotalTime(cartArray) {
    if (!cartArray.length) return 0;
    
    let drinks = [];
    let desserts = [];
    
    cartArray.forEach(item => {
        const menuItem = menuData.find(m => m.id === item.id);
        if (menuItem && menuItem.category === "drink") {
            drinks.push({ ...item, base: menuItem.baseTime });
        } else {
            const base = menuItem ? menuItem.baseTime : 5;
            desserts.push({ ...item, base });
        }
    });
    
    function calculateStationTime(items, maxParallel) {
        if (!items.length) return 0;
        
        const grouped = new Map();
        for (let it of items) {
            if (grouped.has(it.id)) {
                grouped.get(it.id).quantity += it.quantity;
            } else {
                grouped.set(it.id, { baseTime: it.base, quantity: it.quantity });
            }
        }
        
        let totalSequentialTime = 0;
        for (let [_, group] of grouped.entries()) {
            const base = group.baseTime;
            const qty = group.quantity;
            if (qty === 1) {
                totalSequentialTime += base;
            } else {
                const extra = (qty - 1) * (base * 0.5);
                totalSequentialTime += base + extra;
            }
        }
        
        return Math.ceil(totalSequentialTime / maxParallel);
    }
    
    const drinkTime = calculateStationTime(drinks, 2);
    const dessertTime = calculateStationTime(desserts, 3);
    
    let total = Math.max(drinkTime, dessertTime);
    return total === 0 ? 0 : Math.max(total, 2);
}

// ==================== РАБОТА С КОРЗИНОЙ ====================
function updateCartUI() {
    const totalItemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    
    // Обновляем оба бейджа (десктоп и мобильный)
    if (cartBadge) {
        cartBadge.textContent = totalItemsCount;
    }
    if (cartBadgeSticky) {
        cartBadgeSticky.textContent = totalItemsCount;
    }
    
    // Обновляем счетчик в заголовке корзины
    if (itemCountSpan) {
        itemCountSpan.textContent = totalItemsCount;
    }
    
    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<div class="empty-cart">Корзина пуста<br>Выберите блюда из меню</div>';
        cartSummaryDiv.style.display = 'none';
        return;
    }
    
    cartSummaryDiv.style.display = 'block';
    let totalItems = 0;
    let totalPrice = 0;
    
    let cartHtml = '';
    cart.forEach((item) => {
        const menuItem = menuData.find(m => m.id === item.id);
        const itemBaseTime = menuItem ? menuItem.baseTime : 5;
        const itemPrice = menuItem ? menuItem.price : 200;
        totalItems += item.quantity;
        totalPrice += item.quantity * itemPrice;
        
        cartHtml += `
            <div class="cart-item">
                <div class="cart-item-info">
                    <div class="cart-item-name">${escapeHtml(item.name)}</div>
                    <div class="cart-item-meta">${itemBaseTime} мин / порция</div>
                </div>
                <div class="cart-item-controls">
                    <button class="qty-btn" data-action="decr" data-id="${item.id}">−</button>
                    <span class="cart-item-qty">${item.quantity}</span>
                    <button class="qty-btn" data-action="incr" data-id="${item.id}">+</button>
                    <div class="cart-item-price">${item.quantity * itemPrice} ₽</div>
                </div>
            </div>
        `;
    });
    
    cartItemsContainer.innerHTML = cartHtml;
    totalPriceSpan.innerText = totalPrice + ' ₽';
    
    const estTime = calculateRealisticTotalTime(cart);
    prepareTimeSpan.innerText = estTime;
    
    document.querySelectorAll('.qty-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const action = btn.getAttribute('data-action');
            const id = parseInt(btn.getAttribute('data-id'));
            if (action === 'incr') {
                addToCartById(id);
            } else if (action === 'decr') {
                removeOneFromCart(id);
            }
        });
    });
}

function addToCartById(id) {
    const dish = menuData.find(d => d.id === id);
    if (!dish) return;
    const existing = cart.find(item => item.id === id);
    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({
            id: dish.id,
            name: dish.name,
            quantity: 1,
            price: dish.price,
            baseTime: dish.baseTime
        });
    }
    updateCartUI();
}

function removeOneFromCart(id) {
    const index = cart.findIndex(item => item.id === id);
    if (index !== -1) {
        if (cart[index].quantity > 1) {
            cart[index].quantity -= 1;
        } else {
            cart.splice(index, 1);
        }
        updateCartUI();
    }
}

function clearCart() {
    cart = [];
    updateCartUI();
}

function placeOrder() {
    if (cart.length === 0) return;
    const cookTime = calculateRealisticTotalTime(cart);
    const cityNames = { spb: "Санкт-Петербург", msk: "Москва", vn: "Великий Новгород" };
    let itemsList = cart.map(item => `${item.name} x${item.quantity}`).join(', ');
    modalMessage.innerHTML = `Ваш заказ: ${itemsList}<br><br>Доставка в ${cityNames[currentCity]}<br>Время приготовления: <strong>${cookTime} минут</strong><br>Приятного аппетита`;
    modal.classList.add('active');
    cart = [];
    updateCartUI();
}

function scrollToCart() {
    const cartSection = document.querySelector('.cart-section');
    if (cartSection) {
        cartSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

// ==================== ЗАГРУЗКА SVG ИКОНОК ====================
async function loadSvgIcon(url) {
    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error('SVG not found');
        const svgText = await response.text();
        return svgText;
    } catch (error) {
        console.warn(`Не удалось загрузить иконку: ${url}`);
        return null;
    }
}

// ==================== ОТРИСОВКА МЕНЮ ====================
async function buildMenu() {
    menuGrid.innerHTML = '<div style="text-align:center; padding:40px;">Загрузка меню...</div>';
    
    const iconCache = new Map();
    const allDishes = menuData;
    for (const dish of allDishes) {
        if (dish.icon && !iconCache.has(dish.icon)) {
            const svgContent = await loadSvgIcon(dish.icon);
            if (svgContent) iconCache.set(dish.icon, svgContent);
        }
    }
    
    renderMenuByCategory(iconCache);
}

function renderMenuByCategory(iconCache) {
    const filteredDishes = getFilteredMenu();
    
    if (filteredDishes.length === 0) {
        menuGrid.innerHTML = '<div style="text-align:center; padding:40px;">Нет блюд в этой категории</div>';
        return;
    }
    
    menuGrid.innerHTML = '';
    
    for (const dish of filteredDishes) {
        const card = document.createElement('div');
        card.className = 'dish-card';
        
        let imageHtml = '';
        const hasPhoto = dish.image;
        
        if (hasPhoto) {
            imageHtml = `<img class="dish-photo" src="${dish.image}" alt="${dish.name}" onerror="this.style.display='none'; this.parentElement.querySelector('.category-icon').style.display='flex';">`;
            const iconSvg = iconCache.get(dish.icon) || '';
            imageHtml += `<div class="category-icon" style="display: none;">${iconSvg}</div>`;
        } else {
            const iconSvg = iconCache.get(dish.icon) || '';
            imageHtml = `<div class="category-icon">${iconSvg}</div>`;
        }
        
        // Кнопка с иконкой add.svg
        const addButtonHtml = `
            <button class="add-to-cart" data-id="${dish.id}">
                <img src="${ADD_ICON_PATH}" alt="Добавить" class="add-icon" onerror="this.style.display='none'; this.nextElementSibling.style.display='inline';"> 
                <span>Добавить</span>
            </button>
        `;
        
        card.innerHTML = `
            <div class="dish-img">
                ${imageHtml}
            </div>
            <div class="dish-info">
                <div class="dish-title">${escapeHtml(dish.name)}</div>
                <div class="dish-desc">${escapeHtml(dish.desc)}</div>
                <div class="dish-meta">
                    <span class="dish-price">${dish.price} ₽</span>
                    <span class="base-time">
                        <img src="${TIME_ICON_PATH}" alt="время" class="time-icon-small"> ${dish.baseTime} мин
                    </span>
                </div>
                ${addButtonHtml}
            </div>
        `;
        
        menuGrid.appendChild(card);
        
        if (hasPhoto) {
            const img = card.querySelector('.dish-photo');
            const fallbackIcon = card.querySelector('.category-icon');
            if (img && fallbackIcon) {
                img.addEventListener('error', function() {
                    this.style.display = 'none';
                    if (fallbackIcon) fallbackIcon.style.display = 'flex';
                });
            }
        }
        
        const btn = card.querySelector('.add-to-cart');
        if (btn) {
            btn.addEventListener('click', () => {
                addToCartById(dish.id);
            });
        }
    }
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

// ==================== КАСТОМНЫЕ ВЫПАДАЮЩИЕ СПИСКИ ГОРОДОВ ====================
function initCustomSelects() {
    // Десктопный селект
    const customSelect = document.getElementById('customSelect');
    const selectTrigger = document.getElementById('selectTrigger');
    const selectedCitySpan = document.getElementById('selectedCity');
    
    if (customSelect && selectTrigger) {
        selectTrigger.addEventListener('click', (e) => {
            e.stopPropagation();
            customSelect.classList.toggle('open');
        });
        
        const options = document.querySelectorAll('#customSelect .select-option');
        options.forEach(option => {
            option.addEventListener('click', (e) => {
                const value = option.getAttribute('data-value');
                const text = option.textContent;
                
                selectedCitySpan.textContent = text;
                currentCity = value;
                
                // Синхронизируем с мобильным селектом
                const stickySelectedSpan = document.getElementById('selectedCitySticky');
                if (stickySelectedSpan) stickySelectedSpan.textContent = text;
                
                options.forEach(opt => opt.classList.remove('selected'));
                option.classList.add('selected');
                
                // Синхронизируем мобильные опции
                const stickyOptions = document.querySelectorAll('#customSelectSticky .select-option-sticky');
                stickyOptions.forEach(opt => {
                    opt.classList.remove('selected');
                    if (opt.getAttribute('data-value') === value) {
                        opt.classList.add('selected');
                    }
                });
                
                customSelect.classList.remove('open');
            });
        });
    }
    
    // Мобильный селект
    const customSelectSticky = document.getElementById('customSelectSticky');
    const selectTriggerSticky = document.getElementById('selectTriggerSticky');
    const selectedCityStickySpan = document.getElementById('selectedCitySticky');
    
    if (customSelectSticky && selectTriggerSticky) {
        selectTriggerSticky.addEventListener('click', (e) => {
            e.stopPropagation();
            customSelectSticky.classList.toggle('open');
        });
        
        const stickyOptions = document.querySelectorAll('#customSelectSticky .select-option-sticky');
        stickyOptions.forEach(option => {
            option.addEventListener('click', (e) => {
                const value = option.getAttribute('data-value');
                const text = option.textContent;
                
                selectedCityStickySpan.textContent = text;
                currentCity = value;
                
                // Синхронизируем с десктопным селектом
                const desktopSelectedSpan = document.getElementById('selectedCity');
                if (desktopSelectedSpan) desktopSelectedSpan.textContent = text;
                
                stickyOptions.forEach(opt => opt.classList.remove('selected'));
                option.classList.add('selected');
                
                // Синхронизируем десктопные опции
                const desktopOptions = document.querySelectorAll('#customSelect .select-option');
                desktopOptions.forEach(opt => {
                    opt.classList.remove('selected');
                    if (opt.getAttribute('data-value') === value) {
                        opt.classList.add('selected');
                    }
                });
                
                customSelectSticky.classList.remove('open');
            });
        });
    }
    
    // Закрытие при клике вне
    document.addEventListener('click', (e) => {
        if (customSelect && !customSelect.contains(e.target)) {
            customSelect.classList.remove('open');
        }
        if (customSelectSticky && !customSelectSticky.contains(e.target)) {
            customSelectSticky.classList.remove('open');
        }
    });
}

// ==================== ИНИЦИАЛИЗАЦИЯ КАТЕГОРИЙ ====================
function initCategoryFilter() {
    const categoryBtns = document.querySelectorAll('.category-btn');
    
    categoryBtns.forEach(btn => {
        btn.addEventListener('click', async () => {
            categoryBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            currentCategory = btn.getAttribute('data-category');
            
            const iconCache = new Map();
            for (const dish of menuData) {
                if (dish.icon && !iconCache.has(dish.icon)) {
                    const svgContent = await loadSvgIcon(dish.icon);
                    if (svgContent) iconCache.set(dish.icon, svgContent);
                }
            }
            renderMenuByCategory(iconCache);
        });
    });
}

// ==================== ИНИЦИАЛИЗАЦИЯ ====================
document.addEventListener('DOMContentLoaded', () => {
    menuGrid = document.getElementById('menuGrid');
    cartItemsContainer = document.getElementById('cartItemsContainer');
    cartSummaryDiv = document.getElementById('cartSummary');
    totalPriceSpan = document.getElementById('totalPrice');
    prepareTimeSpan = document.getElementById('prepareTime');
    itemCountSpan = document.getElementById('itemCount');
    orderBtn = document.getElementById('orderBtn');
    clearCartBtn = document.getElementById('clearCartBtn');
    modal = document.getElementById('orderModal');
    modalMessage = document.getElementById('modalMessage');
    closeModalBtn = document.getElementById('closeModalBtn');
    cartBadge = document.getElementById('cartBadge');
    cartBadgeSticky = document.getElementById('cartBadgeSticky');
    cartButton = document.getElementById('cartButton');
    cartButtonSticky = document.getElementById('cartButtonSticky');
    
    clearCartBtn.addEventListener('click', clearCart);
    orderBtn.addEventListener('click', placeOrder);
    closeModalBtn.addEventListener('click', () => {
        modal.classList.remove('active');
    });
    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('active');
    });
    
    if (cartButton) {
        cartButton.addEventListener('click', scrollToCart);
    }
    if (cartButtonSticky) {
        cartButtonSticky.addEventListener('click', scrollToCart);
    }
    
    initCustomSelects();
    initCategoryFilter();
    buildMenu();
    updateCartUI();
});