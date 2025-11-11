// app.js
// Minimal, dependency-free color picker UI.
// Usage: include this script in a web page and call createColorPicker(containerOrSelector, options)
// Example: createColorPicker(document.body);

(function () {
    const KEY_RECENTS = 'simple_color_picker_recents_v1';

    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function rgbToHex(r, g, b) {
        return "#" + [r, g, b].map(x => clamp(Math.round(x), 0, 255).toString(16).padStart(2, '0')).join('');
    }
    function hexToRgb(hex) {
        if (!hex) return null;
        hex = hex.replace('#', '');
        if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
        if (hex.length !== 6) return null;
        const n = parseInt(hex, 16);
        return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
    }

    function saveRecent(hex) {
        if (!hex) return;
        const list = JSON.parse(localStorage.getItem(KEY_RECENTS) || '[]');
        const normalized = hex.toLowerCase();
        const filtered = [normalized].concat(list.filter(x => x !== normalized)).slice(0, 8);
        localStorage.setItem(KEY_RECENTS, JSON.stringify(filtered));
    }
    function loadRecents() {
        return JSON.parse(localStorage.getItem(KEY_RECENTS) || '[]');
    }

    function createEl(tag, attrs = {}, children = []) {
        const el = document.createElement(tag);
        for (const k in attrs) {
            if (k === 'style') Object.assign(el.style, attrs[k]);
            else if (k.startsWith('on') && typeof attrs[k] === 'function') el.addEventListener(k.slice(2), attrs[k]);
            else if (k === 'text') el.textContent = attrs[k];
            else el.setAttribute(k, attrs[k]);
        }
        (Array.isArray(children) ? children : [children]).forEach(c => {
            if (typeof c === 'string') el.appendChild(document.createTextNode(c));
            else if (c) el.appendChild(c);
        });
        return el;
    }

    function buildStyles(root) {
        const style = document.createElement('style');
        style.textContent = `
            .scp { font-family: Arial, Helvetica, sans-serif; width: 320px; border:1px solid #ddd; padding:10px; border-radius:6px; background:#fff; box-shadow:0 1px 6px rgba(0,0,0,0.08);}
            .scp .row{display:flex;gap:8px;align-items:center;margin-bottom:8px}
            .scp .swatch{width:40px;height:40px;border-radius:4px;border:1px solid #ccc;cursor:pointer}
            .scp input[type="text"]{flex:1;padding:6px;border:1px solid #ccc;border-radius:4px}
            .scp button{padding:6px 8px;border-radius:4px;border:1px solid #bbb;background:#f7f7f7;cursor:pointer}
            .scp .palette{display:flex;gap:6px;flex-wrap:wrap}
            .scp .recent .swatch{width:30px;height:30px;border-radius:4px;border:1px solid #ddd}
            .scp .labels{font-size:12px;color:#555;margin-bottom:4px}
        `;
        root.appendChild(style);
    }

    function createColorPicker(container, options = {}) {
        const containerEl = (typeof container === 'string') ? document.querySelector(container) : (container || document.body);
        if (!containerEl) throw new Error('Container not found');

        const root = createEl('div', { class: 'scp' });

        buildStyles(root);

        const defaultColors = [
            '#ffffff','#000000','#ff0000','#00ff00','#0000ff',
            '#ffff00','#ff00ff','#00ffff','#888888','#ff8800'
        ];

        // Row: color input + preview + copy
        const inputColor = createEl('input', { type: 'color', value: options.color || '#3498db' });
        const preview = createEl('div', { class: 'swatch', style: { background: inputColor.value } });
        const hexInput = createEl('input', { type: 'text', value: inputColor.value, style: {} });
        const copyBtn = createEl('button', { text: 'Copy' });
        const row1 = createEl('div', { class: 'row' }, [preview, inputColor, hexInput, copyBtn]);

        // Row: RGB display
        const rgbLabel = createEl('div', { class: 'labels', text: 'RGB' });
        const rgbText = createEl('div', { text: '' });
        const row2 = createEl('div', { class: 'row' }, [rgbLabel, rgbText]);

        // Palette
        const paletteLabel = createEl('div', { class: 'labels', text: 'Palette' });
        const palette = createEl('div', { class: 'palette' });
        const paletteRow = createEl('div', {}, [paletteLabel, palette]);

        defaultColors.forEach(c => {
            const s = createEl('div', { class: 'swatch', style: { background: c } });
            s.addEventListener('click', () => setColor(c));
            palette.appendChild(s);
        });

        // Recents
        const recentLabel = createEl('div', { class: 'labels', text: 'Recent' });
        const recentWrap = createEl('div', { class: 'recent palette' });
        const recentRow = createEl('div', {}, [recentLabel, recentWrap]);

        function renderRecents() {
            recentWrap.innerHTML = '';
            loadRecents().forEach(c => {
                const s = createEl('div', { class: 'swatch', style: { background: c } });
                s.addEventListener('click', () => setColor(c));
                recentWrap.appendChild(s);
            });
        }

        function setColor(hex) {
            const rgb = hexToRgb(hex);
            if (!rgb) return;
            inputColor.value = hex;
            preview.style.background = hex;
            hexInput.value = hex.toLowerCase();
            rgbText.textContent = `${rgb.r}, ${rgb.g}, ${rgb.b}`;
            saveRecent(hex);
            renderRecents();
            if (typeof options.onChange === 'function') options.onChange(hex, rgb);
        }

        // Events
        inputColor.addEventListener('input', (e) => setColor(e.target.value));
        hexInput.addEventListener('change', (e) => {
            const v = e.target.value.trim();
            const normalized = v.startsWith('#') ? v : '#' + v;
            const rgb = hexToRgb(normalized);
            if (rgb) setColor(normalized);
            else e.target.value = inputColor.value;
        });
        copyBtn.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(hexInput.value);
                copyBtn.textContent = 'Copied';
                setTimeout(() => copyBtn.textContent = 'Copy', 900);
            } catch (err) {
                copyBtn.textContent = 'Fail';
                setTimeout(() => copyBtn.textContent = 'Copy', 900);
            }
        });

        // Assemble
        root.appendChild(row1);
        root.appendChild(row2);
        root.appendChild(paletteRow);
        root.appendChild(recentRow);

        containerEl.appendChild(root);
        renderRecents();
        setColor(inputColor.value);

        // Return control API
        return {
            el: root,
            getColor: () => inputColor.value,
            setColor,
            onChange: (fn) => { options.onChange = fn; }
        };
    }

    // expose to window
    window.createColorPicker = createColorPicker;

    // Auto-initialize if body is empty (quick demo)
    if (document.readyState === 'complete' || document.readyState === 'interactive') {
        if (document.body && document.body.children.length === 0) {
            createColorPicker(document.body);
        }
    } else {
        document.addEventListener('DOMContentLoaded', () => {
            if (document.body && document.body.children.length === 0) createColorPicker(document.body);
        });
    }
})();