import './style.css';
import './src/styles/lang.css';
import { translations } from './src/translations';
import { languageStore } from './src/store/language';

// Mobile menu functionality
function setupMobileMenu() {
  const mobileMenuToggle = document.querySelector('.mobile-menu-toggle');
  const mainNav = document.querySelector('.main-nav');
  
  if (!mobileMenuToggle || !mainNav) return;
  
  mobileMenuToggle.addEventListener('click', () => {
    mainNav.classList.toggle('active');
    mobileMenuToggle.classList.toggle('active');
    document.body.classList.toggle('menu-open');
  });
  
  const navLinks = document.querySelectorAll('.nav-link');
  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      mainNav.classList.remove('active');
      mobileMenuToggle.classList.remove('active');
      document.body.classList.remove('menu-open');
    });
  });
}

// Language selector functionality
function setupLanguageSelector() {
  const navList = document.querySelector('.nav-list');
  if (!navList) return;

  // Create language selector HTML
  const languageSelector = document.createElement('li');
  languageSelector.className = 'nav-item';
  languageSelector.innerHTML = `
    <div class="language-selector">
      <button class="language-button">
        <i class="fas fa-globe"></i>
        <span class="current-language">English</span>
      </button>
      <div class="language-dropdown">
        <a href="#" data-lang="en" class="language-option active">English</a>
        <a href="#" data-lang="es" class="language-option">Español</a>
        <a href="#" data-lang="fr" class="language-option">Français</a>
        <a href="#" data-lang="ar" class="language-option">العربية</a>
        <a href="#" data-lang="de" class="language-option">Deutsch</a>
        <a href="#" data-lang="pt" class="language-option">Português</a>
      </div>
    </div>
  `;

  navList.appendChild(languageSelector);

  const languageButton = languageSelector.querySelector('.language-button');
  const currentLanguageSpan = languageSelector.querySelector('.current-language');
  const languageOptions = languageSelector.querySelectorAll('.language-option');

  languageButton.addEventListener('click', (e) => {
    e.stopPropagation();
    languageSelector.querySelector('.language-selector').classList.toggle('active');
  });

  languageOptions.forEach(option => {
    option.addEventListener('click', (e) => {
      e.preventDefault();
      const lang = option.getAttribute('data-lang');
      
      // Update active state
      languageOptions.forEach(opt => opt.classList.remove('active'));
      option.classList.add('active');
      
      // Update current language display
      currentLanguageSpan.textContent = option.textContent;
      
      // Update language in store
      languageStore.setLanguage(lang);
      
      // Close dropdown
      languageSelector.querySelector('.language-selector').classList.remove('active');
    });
  });

  // Close dropdown when clicking outside
  document.addEventListener('click', () => {
    languageSelector.querySelector('.language-selector').classList.remove('active');
  });
}

// Update content based on selected language
function updateContent(lang) {
  const translation = translations[lang];
  if (!translation) return;

  // Update navigation
  document.querySelector('.nav-link[href="/"]').textContent = translation.nav.home;
  document.querySelector('.nav-link[href="/merge-pdf"]').textContent = translation.nav.mergePdf;
  document.querySelector('.nav-link[href="/compress-pdf"]').textContent = translation.nav.compressPdf;
  document.querySelector('.nav-link[href="/about"]').textContent = translation.nav.about;

  // Update hero section
  document.querySelector('.subtitle').textContent = translation.hero.subtitle;
  document.querySelector('.title').textContent = translation.hero.title;
  document.querySelector('.hero .description').textContent = translation.hero.description;

  // Update features
  const featureButtons = document.querySelectorAll('.feature-button .inner');
  featureButtons[0].innerHTML = `<i class="fas fa-lock"></i>${translation.features.secure}`;
  featureButtons[1].innerHTML = `<i class="fas fa-bolt"></i>${translation.features.fast}`;
  featureButtons[2].innerHTML = `<i class="fas fa-cloud"></i>${translation.features.cloud}`;

  // Update tools section
  document.querySelector('.tools .section-title').textContent = translation.tools.title;
  document.querySelector('.tools .section-description').textContent = translation.tools.description;

  // Update tool cards
  const toolCards = document.querySelectorAll('.tool-card');
  toolCards.forEach(card => {
    const href = card.getAttribute('href').substring(1); // Remove leading slash
    if (translation.tools[href]) {
      card.querySelector('h3').textContent = translation.tools[href].title;
      card.querySelector('p').textContent = translation.tools[href].description;
    }
  });

  // Update PDF features section
  document.querySelector('.pdf-features .section-title').textContent = translation.pdfFeatures.title;
  document.querySelector('.pdf-features .section-description').textContent = translation.pdfFeatures.description;

  const featureItems = document.querySelectorAll('.feature-item');
  const features = ['easyToUse', 'fastProcessing', 'qualityPreservation', 'crossPlatform', 'smartOptimization', 'security'];
  featureItems.forEach((item, index) => {
    const feature = translation.pdfFeatures[features[index]];
    if (feature) {
      item.querySelector('h3').textContent = feature.title;
      item.querySelector('p').textContent = feature.description;
    }
  });

  // Update trust section
  document.querySelector('.trust-section .section-title').textContent = translation.trust.title;
  document.querySelector('.trust-description').textContent = translation.trust.description;

  // Update footer
  document.querySelector('.footer-nav a[href="/about"]').textContent = translation.footer.about;
  document.querySelector('.footer-nav a[href="/contact"]').textContent = translation.footer.contact;
  document.querySelector('.footer-nav a[href="/terms"]').textContent = translation.footer.terms;
  document.querySelector('.footer-nav a[href="/privacy"]').textContent = translation.footer.privacy;
  document.querySelector('.footer-copyright').textContent = translation.footer.copyright;
}

// Back to Top functionality
function setupBackToTop() {
  const backToTopButton = document.createElement('button');
  backToTopButton.className = 'back-to-top';
  backToTopButton.innerHTML = '<i class="fas fa-arrow-up"></i>';
  document.body.appendChild(backToTopButton);

  const toggleBackToTop = () => {
    if (window.scrollY > 300) {
      backToTopButton.classList.add('visible');
    } else {
      backToTopButton.classList.remove('visible');
    }
  };

  window.addEventListener('scroll', toggleBackToTop);

  backToTopButton.addEventListener('click', () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  });
}

// Initialize all functionality
document.addEventListener('DOMContentLoaded', () => {
  setupMobileMenu();
  setupLanguageSelector();
  setupBackToTop();

  // Subscribe to language changes
  languageStore.subscribe(updateContent);
});