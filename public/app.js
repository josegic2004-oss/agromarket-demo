import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.7.0/firebase-app.js';
import {
    connectAuthEmulator, createUserWithEmailAndPassword, getAuth, onAuthStateChanged,
    sendPasswordResetEmail, signInWithEmailAndPassword, signOut,
} from 'https://www.gstatic.com/firebasejs/12.7.0/firebase-auth.js';
import {
    addDoc, collection, connectFirestoreEmulator, doc, getFirestore, onSnapshot, query,
    runTransaction, serverTimestamp, setDoc, updateDoc, where,
} from 'https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js';
import { cloudinaryConfig, firebaseConfig } from './firebase-config.js';
import { calculateOrder, validateItems } from './pedidos.mjs';

const el = id => document.getElementById(id);
const money = cents => new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' }).format(cents / 100);
const roleNames = { admin: 'Administrador', cliente: 'Cliente', repartidor: 'Repartidor' };
const testCatalog = [
    ['yogur', 'Yogur artesanal', 175, 19], ['empanada', 'Empanada de queso', 100, 18],
    ['jugo', 'Jugo de maracuyá', 150, 15], ['sandwich', 'Sándwich de pollo', 250, 12],
    ['fresas', 'Fresas frescas', 200, 8], ['queso', 'Queso fresco', 300, 6],
    ['banano', 'Banano orgánico', 50, 30], ['cafe', 'Café pasado', 100, 20],
    ['brownie', 'Brownie artesanal', 150, 0],
];
const state = { user: null, profile: null, products: new Map(), orders: [], people: new Map(), cart: new Map(), editId: null, editStock: null, register: false };
const local = ['localhost', '127.0.0.1'].includes(location.hostname) &&
    new URLSearchParams(location.search).get('emulador') === '1';

function notice(text, error = false) {
    el('message').textContent = text;
    el('message').dataset.error = String(error);
}

const errors = {
    'auth/invalid-credential': 'Revisa el correo y la contraseña.',
    'auth/email-already-in-use': 'Ese correo ya tiene cuenta. Inicia sesión.',
    'auth/weak-password': 'Elige una contraseña más larga.',
    'auth/too-many-requests': 'Hay demasiados intentos. Espera y vuelve a probar.',
    'permission-denied': 'Firestore rechazó el acceso. Revisa el rol, el UID y las reglas desplegadas.',
};
function report(error) {
    notice(errors[error.code] || error.message || 'No se pudo completar la acción.', true);
}

function element(tag, text) {
    const item = document.createElement(tag);
    if (text !== undefined) item.textContent = text;
    return item;
}

function button(text, action, secondary = false) {
    const item = element('button', text);
    item.type = 'button';
    if (secondary) item.className = 'plain';
    item.addEventListener('click', () => perform(item, action));
    return item;
}

async function perform(control, action) {
    if (control) control.disabled = true;
    try {
        notice('');
        await action();
    } catch (error) {
        report(error);
    } finally {
        if (control) control.disabled = false;
    }
}

function imageUrl(value) {
    return /^https:\/\/res\.cloudinary\.com\/[A-Za-z0-9_-]+\//.test(value ?? '') ? value : '';
}

async function uploadImage(file) {
    if (!file?.size) return '';
    if (file.size > 2_000_000 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        throw new Error('Elige una imagen JPG, PNG o WebP de hasta 2 MB.');
    }
    const { cloudName, uploadPreset } = cloudinaryConfig;
    if (!/^[A-Za-z0-9_-]+$/.test(cloudName) || !uploadPreset) {
        throw new Error('Completa los datos de Cloudinary en public/firebase-config.js.');
    }
    const form = new FormData();
    form.append('file', file);
    form.append('upload_preset', uploadPreset);
    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: 'POST', body: form,
    });
    const result = await response.json();
    if (!response.ok || !imageUrl(result.secure_url)) {
        throw new Error('Cloudinary no aceptó la imagen. Revisa el preset y el formato.');
    }
    return result.secure_url;
}

function catalogView() {
    const target = el('catalog');
    target.replaceChildren();
    for (const [id, product] of state.products) {
        const card = element('article');
        const url = imageUrl(product.imagen);
        if (url) {
            const photo = element('img');
            photo.src = url;
            photo.alt = product.nombre;
            photo.loading = 'lazy';
            card.append(photo);
        }
        card.append(element('h3', product.nombre), element('p', `${money(product.precio)} · Stock: ${product.stock}`));
        if (state.profile.rol === 'admin') {
            card.append(button('Editar', () => editProduct(id), true));
        } else if (product.stock > 0) {
            card.append(button('Agregar', () => {
                if (!state.cart.has(id) && state.cart.size >= 10) throw new Error('Puedes pedir hasta 10 productos distintos.');
                const quantity = (state.cart.get(id) ?? 0) + 1;
                if (quantity > Math.min(product.stock, 99)) throw new Error('Alcanzaste el máximo disponible.');
                state.cart.set(id, quantity);
                cartView();
            }));
        }
        target.append(card);
    }
    if (!target.childElementCount) target.append(element('p', 'Todavía no hay productos disponibles.'));
}

function cartView() {
    const target = el('cart');
    target.replaceChildren();
    for (const [id, quantity] of state.cart) {
        const line = element('p', `${quantity} × ${state.products.get(id)?.nombre ?? 'Producto retirado'} `);
        line.append(button('Quitar uno', () => {
            if (quantity === 1) state.cart.delete(id);
            else state.cart.set(id, quantity - 1);
            cartView();
        }, true));
        target.append(line);
    }
    if (!state.cart.size) {
        target.append(element('p', 'Tu carrito está vacío.'));
        return;
    }
    try {
        target.append(element('p', `Total estimado con entrega: ${money(calculateOrder(Object.fromEntries(state.cart), state.products).total)}`));
    } catch (error) {
        target.append(element('p', error.message));
    }
}

function editProduct(id = null) {
    const product = state.products.get(id);
    const form = el('product');
    form.reset();
    state.editId = product ? id : null;
    state.editStock = product?.stock ?? null;
    el('product-title').textContent = product ? 'Editar producto' : 'Agregar producto';
    el('cancel-edit').hidden = !product;
    if (product) {
        form.elements.nombre.value = product.nombre;
        form.elements.precio.value = product.precio / 100;
        form.elements.stock.value = product.stock;
        form.elements.activo.checked = product.activo;
        form.scrollIntoView({ block: 'center' });
    }
}

function start() {
    if (!local && !(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.authDomain && firebaseConfig.appId)) {
        notice('Completa la configuración de tu proyecto Firebase siguiendo el README.', true);
        for (const control of el('login').querySelectorAll('input, button')) control.disabled = true;
        return;
    }
    const options = local ? { apiKey: 'demo-key', projectId: 'demo-agromarket', appId: 'demo-agromarket' } : firebaseConfig;
    const app = initializeApp(options);
    const auth = getAuth(app);
    const db = getFirestore(app);
    if (local) {
        connectAuthEmulator(auth, 'http://127.0.0.1:9099');
        connectFirestoreEmulator(db, '127.0.0.1', 8080);
    }
    let stopProfile;
    let subscriptions = [];
    const listen = (source, handle) => subscriptions.push(onSnapshot(source, handle, report));

    function ordersView() {
        const target = el('orders');
        target.replaceChildren();
        for (const { id, data } of state.orders) {
            const panel = element('article');
            panel.append(element('h3', data.estado), element('p', `Entrega: ${data.direccion}`));
            if (Array.isArray(data.detalle)) {
                for (const item of data.detalle) panel.append(element('p', `${item.cantidad} × ${item.nombre}`));
                panel.append(element('strong', `Total confirmado: ${money(data.total)}`));
            } else {
                for (const [productId, quantity] of Object.entries(data.items ?? {})) {
                    panel.append(element('p', `${quantity} × ${state.products.get(productId)?.nombre ?? 'Producto del catálogo'}`));
                }
            }
            if (data.estado === 'Pendiente' && state.profile.rol !== 'repartidor') {
                panel.append(button('Cancelar pedido', () => updateDoc(doc(db, 'pedidos', id), { estado: 'Cancelado' }), true));
            }
            if (data.estado === 'Pendiente' && state.profile.rol === 'admin') {
                const select = element('select');
                select.setAttribute('aria-label', 'Seleccionar repartidor');
                const first = element('option', 'Selecciona repartidor');
                first.value = '';
                select.append(first);
                for (const [uid, person] of state.people) {
                    if (person.rol === 'repartidor') {
                        const option = element('option', person.nombre);
                        option.value = uid;
                        select.append(option);
                    }
                }
                panel.append(select, button('Confirmar y asignar', () => assign(id, select.value)));
            }
            if (state.profile.rol === 'repartidor' && ['Asignado', 'En camino'].includes(data.estado)) {
                const next = data.estado === 'Asignado' ? 'En camino' : 'Entregado';
                panel.append(button(next === 'En camino' ? 'Iniciar entrega' : 'Marcar entregado', () =>
                    updateDoc(doc(db, 'pedidos', id), { estado: next })));
            }
            target.append(panel);
        }
        if (!target.childElementCount) target.append(element('p', 'Aún no hay pedidos.'));
    }

    async function assign(orderId, courierId) {
        if (!courierId) throw new Error('Selecciona un repartidor.');
        const ref = doc(db, 'pedidos', orderId);
        await runTransaction(db, async tx => {
            const [order, courier] = await Promise.all([tx.get(ref), tx.get(doc(db, 'usuarios', courierId))]);
            const data = order.data();
            if (data?.estado !== 'Pendiente' || courier.data()?.rol !== 'repartidor') {
                throw new Error('El pedido o el repartidor ya no está disponible.');
            }
            const pairs = validateItems(data.items);
            const products = await Promise.all(pairs.map(([id]) => tx.get(doc(db, 'productos', id))));
            const catalog = new Map(products.map(p => [p.id, p.data()]));
            const { detail, total } = calculateOrder(data.items, catalog);
            for (const entry of detail) {
                tx.update(doc(db, 'productos', entry.id), { stock: catalog.get(entry.id).stock - entry.cantidad });
            }
            tx.update(ref, { estado: 'Asignado', repartidor: courierId, detalle: detail, total });
        });
        notice('Pedido confirmado y asignado.');
    }

    function switchView(profile) {
        for (const unsubscribe of subscriptions) unsubscribe();
        subscriptions = [];
        state.profile = profile;
        state.products = new Map();
        state.orders = [];
        state.people = new Map();
        editProduct();
        const role = profile?.rol;
        el('dashboard').hidden = !roleNames[role];
        el('access').hidden = Boolean(state.user);
        el('logout').hidden = !state.user;
        if (!roleNames[role]) return;
        el('role-title').textContent = `${roleNames[role]} · ${profile.nombre}`;
        el('catalog-section').hidden = role === 'repartidor';
        el('cart-section').hidden = role !== 'cliente';
        el('inventory').hidden = role !== 'admin';
        el('orders-title').textContent = role === 'repartidor' ? 'Mis entregas' : 'Pedidos';
        ordersView();
        if (role !== 'repartidor') {
            const all = collection(db, 'productos');
            listen(role === 'admin' ? all : query(all, where('activo', '==', true)), snapshot => {
                state.products = new Map(snapshot.docs.map(d => [d.id, d.data()]));
                catalogView();
                cartView();
                ordersView();
            });
        }
        if (role === 'admin') listen(collection(db, 'usuarios'), snapshot => {
            state.people = new Map(snapshot.docs.map(d => [d.id, d.data()]));
            ordersView();
        });
        const orders = collection(db, 'pedidos');
        listen(role === 'admin' ? orders :
            query(orders, where(role === 'cliente' ? 'cliente' : 'repartidor', '==', state.user.uid)), snapshot => {
            state.orders = snapshot.docs.map(d => ({ id: d.id, data: d.data() })).sort((a, b) =>
                (b.data.creadoEn?.seconds ?? 0) - (a.data.creadoEn?.seconds ?? 0));
            ordersView();
        });
    }

    onAuthStateChanged(auth, user => {
        stopProfile?.();
        state.user = user;
        state.cart = new Map();
        switchView(null);
        if (!user) return;
        stopProfile = onSnapshot(doc(db, 'usuarios', user.uid), snapshot => {
            if (!snapshot.exists()) {
                notice('La cuenta existe en Authentication. Crea su perfil en Firestore con este UID: ' + user.uid, true);
                return;
            }
            notice('');
            switchView(snapshot.data());
        }, report);
    }, report);

    el('switch').onclick = () => {
        state.register = !state.register;
        el('login-title').textContent = state.register ? 'Crear cuenta de cliente' : 'Iniciar sesión';
        el('name-label').hidden = !state.register;
        el('name').required = state.register;
        el('submit-login').textContent = state.register ? 'Registrarme' : 'Entrar';
        el('switch').textContent = state.register ? 'Ya tengo cuenta' : 'Crear cuenta';
        el('reset').hidden = state.register;
    };
    el('login').onsubmit = event => {
        event.preventDefault();
        const { email, password } = event.target.elements;
        perform(el('submit-login'), async () => {
            if (!state.register) {
                await signInWithEmailAndPassword(auth, email.value.trim(), password.value);
                return;
            }
            const nombre = el('name').value.trim();
            if (!nombre) throw new Error('Escribe tu nombre.');
            const credential = await createUserWithEmailAndPassword(auth, email.value.trim(), password.value);
            await setDoc(doc(db, 'usuarios', credential.user.uid), {
                nombre, correo: credential.user.email, rol: 'cliente', creadoEn: serverTimestamp(),
            });
        });
    };
    el('reset').onclick = () => perform(el('reset'), async () => {
        const email = el('login').elements.email.value.trim();
        if (!email) throw new Error('Escribe tu correo antes de solicitar la recuperación.');
        await sendPasswordResetEmail(auth, email);
        notice('Si tu dirección puede recibir mensajes, revisa el correo de recuperación.');
    });
    el('logout').onclick = () => perform(el('logout'), () => signOut(auth));

    el('checkout').onsubmit = event => {
        event.preventDefault();
        const data = new FormData(event.target);
        perform(event.submitter, async () => {
            const items = Object.fromEntries(state.cart);
            calculateOrder(items, state.products);
            const direccion = String(data.get('direccion')).trim();
            if (!direccion) throw new Error('Escribe un punto de entrega.');
            await addDoc(collection(db, 'pedidos'), {
                cliente: state.user.uid, repartidor: null, estado: 'Pendiente', direccion, items,
                creadoEn: serverTimestamp(),
            });
            state.cart.clear();
            event.target.reset();
            cartView();
            notice('Pedido enviado al administrador.');
        });
    };
    el('seed').onclick = () => perform(el('seed'), async () => {
        await runTransaction(db, async tx => {
            const refs = testCatalog.map(([id]) => doc(db, 'productos', id));
            const products = await Promise.all(refs.map(ref => tx.get(ref)));
            testCatalog.forEach(([, nombre, precio, stock], index) => {
                if (!products[index].exists()) tx.set(refs[index], { nombre, precio, stock, activo: true, imagen: '' });
            });
        });
        notice('Catálogo de ejemplo listo.');
    });
    el('cancel-edit').onclick = () => editProduct();
    el('product').onsubmit = event => {
        event.preventDefault();
        const data = new FormData(event.target);
        const id = state.editId;
        const originalStock = state.editStock;
        perform(event.submitter, async () => {
            const nombre = String(data.get('nombre')).trim();
            if (!nombre) throw new Error('Escribe un nombre para el producto.');
            const uploaded = await uploadImage(data.get('imagen'));
            const product = {
                nombre, precio: Math.round(Number(data.get('precio')) * 100), stock: Number(data.get('stock')),
                activo: data.has('activo'), imagen: uploaded || state.products.get(id)?.imagen || '',
            };
            if (id) {
                await runTransaction(db, async tx => {
                    const ref = doc(db, 'productos', id);
                    const current = (await tx.get(ref)).data();
                    if (!current || (product.stock !== originalStock && current.stock !== originalStock)) {
                        throw new Error('El stock cambió. Vuelve a abrir el producto antes de editarlo.');
                    }
                    tx.update(ref, {
                        ...product,
                        stock: product.stock === originalStock ? current.stock : product.stock,
                        imagen: uploaded || current.imagen,
                    });
                });
            } else await addDoc(collection(db, 'productos'), product);
            editProduct();
            notice('Producto guardado.');
        });
    };
}

start();
