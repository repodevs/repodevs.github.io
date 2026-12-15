---
layout: null
---
document.addEventListener('DOMContentLoaded', function () {
  var panelCover = document.querySelector('.panel-cover');
  var contentWrapper = document.querySelector('.content-wrapper');
  var navWrapper = document.querySelector('.navigation-wrapper');
  var mobileMenuBtn = document.querySelector('.btn-mobile-menu');
  var mobileMenuIcon = document.querySelector('.btn-mobile-menu__icon');

  document.querySelectorAll('a.blog-button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!panelCover || panelCover.classList.contains('panel-cover--collapsed')) return;
      if (window.innerWidth < 960) {
        panelCover.classList.add('panel-cover--collapsed');
        if (contentWrapper) contentWrapper.classList.add('animated', 'slideInRight');
      } else {
        panelCover.classList.add('panel-cover--collapsed');
      }
    });
  });

  if (window.location.hash === '#story' && panelCover) {
    panelCover.classList.add('panel-cover--collapsed');
  }

  if (window.location.pathname !== '/' && window.location.pathname !== '/index.html' && panelCover) {
    panelCover.classList.add('panel-cover--collapsed');
  }

  if (mobileMenuBtn) {
    mobileMenuBtn.addEventListener('click', function () {
      if (navWrapper) navWrapper.classList.toggle('visible');
      if (mobileMenuIcon) {
        mobileMenuIcon.classList.toggle('icon-list');
        mobileMenuIcon.classList.toggle('icon-x-circle');
      }
    });
  }

  document.querySelectorAll('.navigation-wrapper .blog-button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (navWrapper) navWrapper.classList.toggle('visible');
      if (mobileMenuIcon) {
        mobileMenuIcon.classList.toggle('icon-list');
        mobileMenuIcon.classList.toggle('icon-x-circle');
      }
    });
  });
});
