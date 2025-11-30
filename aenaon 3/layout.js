function loadMenuData(callback) {
    if (typeof MENU_DATA !== 'undefined') { callback(); return; }
    const script = document.createElement('script');
    script.src = 'menu.js?v=' + Date.now();
    script.onload = callback;
    script.onerror = () => { callback(); }; // Fallback if empty
    document.head.appendChild(script);
}

document.addEventListener('DOMContentLoaded', () => {
    loadMenuData(() => { initLayout(); });
});

function initLayout() {
    const path = window.location.pathname;
    const page = path.split("/").pop(); 
    const isBackend = page.includes('cms');

    if (isBackend) {
        renderAdminBar(page);
    } else {
        renderPublicNavbar(page, path);
    }
    if (window.lucide) lucide.createIcons();
}

// --- ADMIN BAR (Παραμένει ίδιο) ---
function renderAdminBar(currentPage) {
    const activeClass = "bg-brand-600 text-white shadow-sm";
    const inactiveClass = "text-slate-400 hover:text-white hover:bg-slate-700";
    
    const adminHtml = `
    <nav class="fixed top-0 w-full z-[100] bg-slate-900 border-b border-slate-700 h-12 flex justify-between items-center px-4 shadow-md select-none font-sans text-sm">
        <div class="flex items-center gap-6">
            <div class="flex items-center gap-2 text-slate-100 font-black tracking-widest text-xs uppercase opacity-80">
                <i data-lucide="shield" class="w-3 h-3"></i> Admin
            </div>
            <div class="flex items-center bg-slate-800 rounded-md p-1 gap-1">
                <a href="cms.html" class="px-3 py-1 text-xs font-bold rounded transition-all ${currentPage === 'cms.html' ? activeClass : inactiveClass}">Courses</a>
                <a href="magazine_cms.html" class="px-3 py-1 text-xs font-bold rounded transition-all ${currentPage === 'magazine_cms.html' ? activeClass : inactiveClass}">Magazine</a>
                <a href="menu_cms.html" class="px-3 py-1 text-xs font-bold rounded transition-all ${currentPage === 'menu_cms.html' ? activeClass : inactiveClass}">Menu</a>
            </div>
        </div>
        <a href="index.html" target="_blank" class="flex items-center gap-2 text-xs font-bold text-brand-400 hover:text-brand-300 transition group">
            <span>View Live Site</span>
            <i data-lucide="external-link" class="w-3 h-3 group-hover:translate-x-0.5 transition-transform"></i>
        </a>
    </nav>`;
    document.body.insertAdjacentHTML('afterbegin', adminHtml);
    document.body.style.paddingTop = "48px"; 
}

// --- PUBLIC NAVBAR (2 LEVELS) ---
function renderPublicNavbar(page, path) {
    // Helper Styles
    const activeClass = "text-brand-600 border-b-2 border-brand-600";
    const inactiveClass = "text-slate-600 hover:text-brand-600 transition duration-300";
    
    // isActive Checker
    const isActive = (url) => {
        const cleanUrl = url.replace('./', '');
        return (page === cleanUrl) || (page === '' && cleanUrl === 'index.html');
    };

    // 1. DESKTOP LINKS GENERATOR
    const desktopLinks = (MENU_DATA || []).map(item => {
        if (item.children && item.children.length > 0) {
            // DROPDOWN PARENT
            return `
            <div class="relative group h-full flex items-center">
                <a href="${item.url}" class="flex items-center gap-1 text-sm font-bold text-slate-600 hover:text-brand-600 transition cursor-pointer py-4">
                    ${item.title} <i data-lucide="chevron-down" class="w-3 h-3 mt-0.5 transition-transform group-hover:rotate-180"></i>
                </a>
                <!-- Dropdown Panel -->
                <div class="absolute top-full left-0 w-48 bg-white border border-slate-100 rounded-xl shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 transform translate-y-2 group-hover:translate-y-0 p-2 flex flex-col gap-1">
                    ${item.children.map(child => `
                        <a href="${child.url}" class="block px-3 py-2 text-sm font-medium text-slate-600 hover:text-brand-600 hover:bg-slate-50 rounded-lg transition ${isActive(child.url) ? 'text-brand-600 bg-slate-50' : ''}">
                            ${child.title}
                        </a>
                    `).join('')}
                </div>
            </div>
            `;
        } else {
            // SIMPLE LINK
            return `<a href="${item.url}" class="text-sm font-bold py-4 ${isActive(item.url) ? activeClass : inactiveClass}">${item.title}</a>`;
        }
    }).join('');

    // 2. MOBILE LINKS GENERATOR (Accordion)
    const mobileLinks = (MENU_DATA || []).map((item, idx) => {
        if (item.children && item.children.length > 0) {
            return `
            <div class="border-b border-slate-100 last:border-0">
                <button onclick="toggleMobileSub(${idx})" class="flex justify-between items-center w-full py-4 text-lg font-bold text-slate-800">
                    ${item.title} <i id="mobIcon-${idx}" data-lucide="chevron-down" class="w-5 h-5 transition-transform text-slate-400"></i>
                </button>
                <div id="mobSub-${idx}" class="hidden flex-col gap-2 pb-4 pl-4 bg-slate-50/50 rounded-lg mb-2">
                    ${item.children.map(child => `
                        <a href="${child.url}" class="block py-2 text-base font-medium text-slate-600 hover:text-brand-600 ${isActive(child.url) ? 'text-brand-600' : ''}">
                            ${child.title}
                        </a>
                    `).join('')}
                </div>
            </div>
            `;
        } else {
            return `
            <a href="${item.url}" class="block w-full py-4 text-lg font-bold border-b border-slate-100 text-slate-800 ${isActive(item.url) ? 'text-brand-600' : ''}">
                ${item.title}
            </a>`;
        }
    }).join('');

    const headerHtml = `
    <nav class="fixed w-full z-50 bg-white/95 backdrop-blur border-b border-slate-200 px-4 transition-all duration-300 font-sans">
        <div class="max-w-7xl mx-auto flex justify-between items-center h-16 relative z-50">
            <a href="index.html" class="text-xl font-black tracking-tighter flex items-center gap-2 group cursor-pointer mr-auto text-slate-900">
                <i data-lucide="infinity" class="text-brand-600 group-hover:rotate-180 transition-transform duration-700"></i>
                <span>AENAON<span class="text-brand-600">RUN</span></span>
            </a>
            
            <div id="mobileNavbarProgress" class="hidden md:hidden items-center gap-2 bg-slate-50 border border-slate-100 px-2 py-1 rounded-lg mr-3">
                <div class="w-10 h-1.5 bg-slate-200 rounded-full overflow-hidden"><div id="mobileNavbarProgressBar" class="h-full bg-brand-500 transition-all duration-1000" style="width: 0%"></div></div>
                <span id="mobileNavbarProgressText" class="text-[10px] font-bold text-brand-600">0%</span>
            </div>

            <!-- DESKTOP MENU -->
            <div class="hidden md:flex items-center gap-8 h-full">
                <div class="flex gap-8 h-full items-center">
                    ${desktopLinks}
                </div>
                <div id="globalProgressContainer" class="hidden items-center gap-3 bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200 shadow-sm transition-opacity">
                    <div class="w-24 h-1.5 bg-slate-200 rounded-full overflow-hidden"><div id="progressBar" class="h-full bg-brand-500 transition-all duration-1000" style="width: 0%"></div></div>
                    <span id="progressText" class="text-[10px] font-bold text-slate-600 w-12 text-right">0%</span>
                </div>
            </div>

            <!-- MOBILE HAMBURGER -->
            <button id="mobileMenuBtn" class="md:hidden p-2 text-slate-800 hover:text-brand-600 transition bg-slate-50 rounded-lg border border-slate-200">
                <i id="menuIcon" data-lucide="menu" class="w-6 h-6"></i>
            </button>
        </div>

        <!-- MOBILE MENU DRAWER -->
        <div id="mobileMenu" class="hidden fixed inset-0 z-40 bg-white flex flex-col pt-20 px-6 space-y-2 animate-fade-in md:hidden overflow-y-auto pb-20">
            ${mobileLinks}
            <div class="mt-auto pt-8 pb-8 text-center text-slate-300 text-xs">
                &copy; Aenaon Run Academy
            </div>
        </div>
    </nav>`;

    document.body.insertAdjacentHTML('afterbegin', headerHtml);
    
    const footer = document.createElement('footer');
    footer.className = "bg-slate-900 text-slate-500 text-center p-8 mt-auto text-sm border-t border-slate-800";
    footer.innerHTML = `<div class="flex justify-center items-center gap-2 mb-4"><i data-lucide="infinity" class="w-4 h-4 text-brand-600"></i><span class="font-bold text-slate-400">AENAON RUN</span></div><p>&copy; ${new Date().getFullYear()} All rights reserved.</p>`;
    document.body.append(footer);

    const btn = document.getElementById('mobileMenuBtn');
    const menu = document.getElementById('mobileMenu');
    if(btn) {
        btn.addEventListener('click', () => {
            const isHidden = menu.classList.contains('hidden');
            if (isHidden) {
                menu.classList.remove('hidden');
                document.body.style.overflow = 'hidden'; 
                btn.classList.add('bg-red-50', 'text-red-600', 'border-red-200');
                btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-x"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
            } else {
                menu.classList.add('hidden');
                document.body.style.overflow = ''; 
                btn.classList.remove('bg-red-50', 'text-red-600', 'border-red-200');
                btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-menu"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>';
            }
        });
    }
}

// Global function for Mobile Accordion
window.toggleMobileSub = (idx) => {
    const sub = document.getElementById(`mobSub-${idx}`);
    const icon = document.getElementById(`mobIcon-${idx}`);
    if(sub.classList.contains('hidden')) {
        sub.classList.remove('hidden');
        sub.classList.add('flex');
        icon.style.transform = 'rotate(180deg)';
    } else {
        sub.classList.add('hidden');
        sub.classList.remove('flex');
        icon.style.transform = 'rotate(0deg)';
    }
};

function syncMobileProgress(pct) {
    const mobCont = document.getElementById('mobileNavbarProgress');
    const mobBar = document.getElementById('mobileNavbarProgressBar');
    const mobText = document.getElementById('mobileNavbarProgressText');
    if(mobBar && mobText && mobCont) {
        mobCont.classList.remove('hidden');
        mobCont.classList.add('flex');
        mobBar.style.width = `${pct}%`;
        mobText.innerText = `${pct}%`;
    }
}