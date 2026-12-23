/* ==========================================================================
   Capturing Moments — Core UI Utilities, Auth, Discovery, Profile, Booking
   ========================================================================== */

(function (global) {
  'use strict';

  const SESSION_KEY = 'cm_session_user_id_v1';

  const AppState = {
    view: 'home',
    dashTab: 'overview',
    userId: localStorage.getItem(SESSION_KEY) || null,
    filters: {
      query: '',
      location: '',
      category: '',
      attire: '',
      maxPrice: '',
      minRating: '',
      date: ''
    },
    selectedPurpose: '',
    selectedAttire: '',
    portfolioFilter: 'All',
    bookingStatusFilter: 'all',
    adminBookingFilter: 'all',
    adminBookingQuery: '',
    adminUserQuery: '',
    calendarYear: new Date().getFullYear(),
    calendarMonth: new Date().getMonth(),
    lightboxItems: [],
    lightboxIndex: 0,
    profileTab: 'portfolio',
    profileModalId: null
  };

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatINR(num) {
    const n = Number(num) || 0;
    return '₹' + n.toLocaleString('en-IN');
  }

  function formatDate(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr + 'T00:00:00');
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function initials(name) {
    return String(name || 'CM')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(s => s[0] ? s[0].toUpperCase() : '')
      .join('');
  }

  function getCurrentUser() {
    if (!AppState.userId) return null;
    return CM_DB.state.users.find(u => u.id === AppState.userId) || null;
  }

  function setSession(userId) {
    AppState.userId = userId;
    if (userId) {
      localStorage.setItem(SESSION_KEY, userId);
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  }

  function toast(message, type = 'info') {
    const wrap = document.getElementById('toastContainer');
    if (!wrap) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    const icon = type === 'ok' ? '✓' : type === 'err' ? '!' : type === 'warn' ? '•' : '✦';
    el.innerHTML = `<span style="font-weight:700">${icon}</span><span>${esc(message)}</span>`;
    wrap.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'all 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3600);
  }

  function statusBadge(status) {
    const map = {
      approved: ['badge-ok', 'Approved'],
      confirmed: ['badge-ok', 'Confirmed'],
      active: ['badge-ok', 'Active'],
      completed: ['badge-info', 'Completed'],
      pending: ['badge-warn', 'Pending'],
      rejected: ['badge-danger', 'Rejected'],
      cancelled: ['badge-danger', 'Cancelled'],
      suspended: ['badge-muted', 'Suspended']
    };
    const [cls, label] = map[status] || ['badge-muted', status || 'Unknown'];
    return `<span class="badge ${cls}">${esc(label)}</span>`;
  }

  function starsHtml(rating) {
    const full = Math.round(Number(rating) || 0);
    return '★'.repeat(Math.max(0, Math.min(5, full))) + '☆'.repeat(Math.max(0, 5 - full));
  }

  function avatarHtml(src, name, cls = 'photographer-avatar') {
    if (src) {
      return `<img class="${cls}" src="${esc(src)}" alt="${esc(name)}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'" /><span class="${cls}" style="display:none">${esc(initials(name))}</span>`;
    }
    return `<span class="${cls}">${esc(initials(name))}</span>`;
  }

  function openModal(html, size = '') {
    const backdrop = document.getElementById('modalBackdrop');
    const dialog = document.getElementById('modalDialog');
    const body = document.getElementById('modalBody');
    dialog.className = 'modal-dialog' + (size ? ` modal-${size}` : '');
    body.innerHTML = html;
    backdrop.classList.remove('hidden');
    backdrop.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    const backdrop = document.getElementById('modalBackdrop');
    backdrop.classList.add('hidden');
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    AppState.profileModalId = null;
  }

  function navigate(view, opts = {}) {
    AppState.view = view;
    if (opts.dashTab) AppState.dashTab = opts.dashTab;
    if (view === 'dashboard' && !getCurrentUser()) {
      openAuthModal('login');
      return;
    }
    window.location.hash = view;
    document.getElementById('mobileDrawer')?.classList.add('hidden');
    renderHeader();
    renderMain();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ------------------------------------------------------------------------
     Header & Footer Sync
     ------------------------------------------------------------------------ */
  function renderHeader() {
    const user = getCurrentUser();
    const navDash = document.getElementById('navDashboard');
    const mobDash = document.getElementById('mobileNavDashboard');
    const actions = document.getElementById('headerActions');
    const mobActions = document.getElementById('mobileAuthActions');

    if (user) {
      const label = user.role === 'admin' ? 'Admin Center' : user.role === 'photographer' ? 'Studio Panel' : 'My Bookings';
      navDash.textContent = label;
      navDash.classList.remove('hidden');
      mobDash.textContent = label;
      mobDash.classList.remove('hidden');

      let photoAvatar = '';
      if (user.role === 'photographer' && user.photographerId) {
        const p = CM_DB.state.photographers.find(x => x.id === user.photographerId);
        if (p) photoAvatar = p.avatar;
      }

      const pendingCount = getPendingNotificationCount(user);

      actions.innerHTML = `
        <button class="notif-btn" id="btnAwsFeed" title="AWS Activity & Alerts">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
            <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
          </svg>
          ${pendingCount > 0 ? '<span class="notif-dot"></span>' : ''}
        </button>
        <button class="user-pill" data-nav="dashboard">
          <span class="user-avatar-sm">${photoAvatar ? `<img src="${esc(photoAvatar)}" alt="${esc(user.name)}" />` : esc(initials(user.name))}</span>
          <span class="user-pill-info">
            <span class="user-pill-name">${esc(user.name.split(' ')[0])}</span>
            <span class="user-pill-role">${esc(user.role)}</span>
          </span>
        </button>
        <button class="btn btn-sm btn-outline" id="btnLogout">Log Out</button>
      `;

      mobActions.innerHTML = `
        <button class="btn btn-primary btn-block" data-nav="dashboard">${esc(label)} (${esc(user.name)})</button>
        <button class="btn btn-outline btn-block" id="btnMobLogout">Log Out</button>
      `;

      document.getElementById('btnLogout')?.addEventListener('click', handleLogout);
      document.getElementById('btnMobLogout')?.addEventListener('click', handleLogout);
      document.getElementById('btnAwsFeed')?.addEventListener('click', openNotificationsModal);
    } else {
      navDash.classList.add('hidden');
      mobDash.classList.add('hidden');
      actions.innerHTML = `
        <button class="btn btn-ghost btn-sm" data-open-auth="login">Sign In</button>
        <button class="btn btn-primary btn-sm" data-open-auth="register">Get Started</button>
      `;
      mobActions.innerHTML = `
        <button class="btn btn-outline btn-block" data-open-auth="login">Sign In</button>
        <button class="btn btn-primary btn-block" data-open-auth="register">Create Account</button>
      `;
    }

    document.querySelectorAll('.main-nav .nav-link, .mobile-nav-links .nav-link').forEach(el => {
      el.classList.toggle('active', el.dataset.nav === AppState.view);
    });

    const footerChip = document.getElementById('footerAwsChip');
    if (footerChip && global.AWSService) {
      footerChip.querySelector('span:last-child').textContent = AWSService.getModeLabel();
    }
  }

  function getPendingNotificationCount(user) {
    if (!user) return 0;
    if (user.role === 'admin') {
      return CM_DB.state.photographers.filter(p => p.approvalStatus === 'pending').length;
    }
    if (user.role === 'photographer') {
      return CM_DB.state.bookings.filter(b => b.photographerId === user.photographerId && b.status === 'pending').length;
    }
    return CM_DB.state.bookings.filter(b => b.customerId === user.id && b.status === 'confirmed').length;
  }

  function handleLogout() {
    const u = getCurrentUser();
    if (u && global.AWSService) AWSService.authEvent('SignOut', u.email, u.role);
    setSession(null);
    toast('You have been signed out.', 'info');
    navigate('home');
  }

  /* ------------------------------------------------------------------------
     Main View Router
     ------------------------------------------------------------------------ */
  function renderMain() {
    const main = document.getElementById('appMain');
    if (!main) return;
    switch (AppState.view) {
      case 'explore':
        main.innerHTML = renderExploreView();
        bindExploreEvents();
        break;
      case 'portfolios':
        main.innerHTML = renderPortfoliosView();
        bindPortfolioEvents();
        break;
      case 'styling':
        main.innerHTML = renderStylingView();
        bindStylingEvents();
        break;
      case 'aws':
        main.innerHTML = renderAwsView();
        bindAwsEvents();
        break;
      case 'dashboard':
        main.innerHTML = global.CM_Dashboards.renderDashboard();
        global.CM_Dashboards.bindDashboardEvents();
        break;
      case 'home':
      default:
        main.innerHTML = renderHomeView();
        bindHomeEvents();
        break;
    }
  }

  /* ------------------------------------------------------------------------
     HOME VIEW
     ------------------------------------------------------------------------ */
  function renderHomeView() {
    const approved = CM_DB.state.photographers.filter(p => p.approvalStatus === 'approved');
    const featured = approved.slice(0, 6);
    const portfolioPreview = CM_DB.state.portfolio.slice(0, 9);
    const reviewsPreview = CM_DB.state.reviews.slice(0, 3);
    const totalBookings = CM_DB.state.bookings.length + 1240;
    const allRatings = CM_DB.state.reviews;
    const avgPlatform = allRatings.length
      ? (allRatings.reduce((a, r) => a + r.rating, 0) / allRatings.length).toFixed(1)
      : '4.9';

    return `
      <!-- Hero -->
      <section class="hero">
        <div class="hero-bg">
          <img src="assets/images/wedding-1.jpg" alt="Capturing Moments editorial wedding photography" />
        </div>
        <div class="hero-overlay"></div>
        <div class="container hero-content">
          <div class="hero-eyebrow">
            <span class="dot"></span>
            <span>AWS-Powered Photographers Booking Platform</span>
          </div>
          <h1>Framing life’s finest<br /><em>unscripted</em> moments.</h1>
          <p class="hero-sub">
            Discover verified editorial photographers, explore curated S3-hosted portfolios, check live calendar availability, and reserve your session with confidence.
          </p>

          <form class="hero-search" id="heroSearchForm">
            <div class="search-cell">
              <label for="hsLocation">Location</label>
              <select id="hsLocation">
                <option value="">All Cities</option>
                ${CM_DB.LOCATIONS.map(loc => `<option value="${esc(loc)}">${esc(loc)}</option>`).join('')}
              </select>
            </div>
            <div class="search-cell">
              <label for="hsCategory">Category</label>
              <select id="hsCategory">
                <option value="">Any Style</option>
                ${CM_DB.CATEGORIES.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
              </select>
            </div>
            <div class="search-cell">
              <label for="hsDate">Event Date</label>
              <input type="date" id="hsDate" min="${CM_DB.offsetDate(0)}" />
            </div>
            <button type="submit" class="btn btn-accent btn-lg">Find Talent</button>
          </form>

          <div class="hero-stats">
            <div class="hero-stat">
              <strong>${approved.length}+</strong>
              <span>Verified Photographers</span>
            </div>
            <div class="hero-stat">
              <strong>${totalBookings.toLocaleString('en-IN')}</strong>
              <span>Sessions Booked</span>
            </div>
            <div class="hero-stat">
              <strong>${avgPlatform} / 5</strong>
              <span>Average Client Rating</span>
            </div>
          </div>
        </div>
      </section>

      <!-- Featured Photographers -->
      <section class="section">
        <div class="container">
          <div class="section-head">
            <div>
              <p class="section-eyebrow">Curated Roster</p>
              <h2 class="section-title">Featured <em>photographers</em></h2>
              <p class="section-sub">Every studio is reviewed and approved by our Admin team for artistic craft, reliability, and gallery quality.</p>
            </div>
            <button class="btn btn-outline" data-nav="explore">View All Photographers →</button>
          </div>
          <div class="photographers-grid">
            ${featured.map(renderPhotographerCard).join('')}
          </div>
        </div>
      </section>

      <!-- Attires & Occasion Purposes Editorial Preview -->
      <section class="section section-white">
        <div class="container">
          <div class="section-head">
            <div>
              <div class="ornament-divider">Atelier Lookbook</div>
              <h2 class="section-title">Curated <em>attires</em> &amp; styling palettes</h2>
              <p class="section-sub">Pair your wedding silks, minimalist ivory linen, or black-tie couture with photographers who specialize in that exact lighting and tone.</p>
            </div>
            <button class="btn btn-outline" data-nav="styling">Explore All Attires &amp; Purposes →</button>
          </div>

          <div class="attire-grid">
            ${CM_DB.ATTIRE_STYLES.slice(0, 4).map(renderAttireCard).join('')}
          </div>

          <div class="luxury-banner" style="margin-top:42px">
            <div>
              <p class="section-eyebrow" style="color:#E2B780">10 Bespoke Occasions</p>
              <h2>From <em>Haldi sunlight</em> to black-tie galas.</h2>
              <p>Discover tailored photography packages across Heritage Royal Weddings, Pre-Wedding Stories, Couture Fashion Lookbooks, Newborn Milestones, and Luxury Brand Launches.</p>
            </div>
            <button class="btn btn-accent btn-lg" data-nav="styling">Browse Occasion Purposes</button>
          </div>
        </div>
      </section>

      <!-- Curated Portfolio Strip -->
      <section class="section section-soft">
        <div class="container">
          <div class="section-head">
            <div>
              <p class="section-eyebrow">Visual Archive</p>
              <h2 class="section-title">Recent <em>portfolio</em> highlights</h2>
              <p class="section-sub">High-resolution imagery delivered securely through Amazon S3 &amp; CloudFront edge distribution.</p>
            </div>
            <button class="btn btn-outline" data-nav="portfolios">Explore Full Gallery →</button>
          </div>
          <div class="gallery-grid">
            ${portfolioPreview.map((item, idx) => renderGalleryItem(item, idx, 'home')).join('')}
          </div>
        </div>
      </section>

      <!-- How It Works -->
      <section class="section section-white">
        <div class="container">
          <div class="section-head-center">
            <p class="section-eyebrow">Effortless Process</p>
            <h2 class="section-title">From discovery to <em>confirmed booking</em></h2>
            <p class="section-sub">Built for clarity across every step—whether you are planning a wedding, portrait shoot, or brand campaign.</p>
          </div>
          <div class="steps-grid">
            <div class="step-card">
              <div class="step-num">01</div>
              <h3>Search &amp; Filter</h3>
              <p>Filter photographers by city, specialty, budget, rating, and real-time event date availability.</p>
            </div>
            <div class="step-card">
              <div class="step-num">02</div>
              <h3>Explore Portfolios</h3>
              <p>Inspect full-resolution galleries, transparent package pricing, camera gear, and verified reviews.</p>
            </div>
            <div class="step-card">
              <div class="step-num">03</div>
              <h3>Book Instantly</h3>
              <p>Select your package, time slot, and venue. Receive a unique booking ID and instant AWS SES alert.</p>
            </div>
            <div class="step-card">
              <div class="step-num">04</div>
              <h3>Track &amp; Review</h3>
              <p>Monitor live approval status, manage cancellations, and share ratings once your gallery is complete.</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Three User Roles Showcase -->
      <section class="section">
        <div class="container">
          <div class="section-head-center">
            <p class="section-eyebrow">Built For Everyone</p>
            <h2 class="section-title">Three tailored <em>workspaces</em></h2>
            <p class="section-sub">Role-based access controls powered by Amazon Cognito groups give every user the exact tools they need.</p>
          </div>
          <div class="roles-banner">
            <div class="role-card">
              <div class="role-icon">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
              </div>
              <h3>Customer</h3>
              <ul>
                <li>Browse &amp; search by location and style</li>
                <li>Check live availability calendars</li>
                <li>Book, track status, or cancel sessions</li>
                <li>Post verified ratings &amp; reviews</li>
              </ul>
              <button class="btn btn-outline btn-sm" data-quick-demo="customer">Explore Customer View</button>
            </div>

            <div class="role-card">
              <div class="role-icon">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>
              </div>
              <h3>Photographer</h3>
              <ul>
                <li>Upload portfolio photos (S3 presigned flow)</li>
                <li>Manage categories, pricing &amp; packages</li>
                <li>Block/unblock calendar availability</li>
                <li>Accept requests &amp; manage customer notes</li>
              </ul>
              <button class="btn btn-outline btn-sm" data-quick-demo="photographer">Open Studio Panel</button>
            </div>

            <div class="role-card">
              <div class="role-icon">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
              </div>
              <h3>Admin</h3>
              <ul>
                <li>Approve or reject photographer registrations</li>
                <li>Manage customers &amp; photographer accounts</li>
                <li>Monitor all bookings &amp; export CSV reports</li>
                <li>View platform analytics &amp; AWS Cloud logs</li>
              </ul>
              <button class="btn btn-outline btn-sm" data-quick-demo="admin">Open Admin Center</button>
            </div>
          </div>
        </div>
      </section>

      <!-- Verified Reviews -->
      <section class="section section-soft">
        <div class="container">
          <div class="section-head">
            <div>
              <p class="section-eyebrow">Client Stories</p>
              <h2 class="section-title">Loved by <em>discerning</em> clients</h2>
            </div>
          </div>
          <div class="reviews-grid">
            ${reviewsPreview.map(r => {
              const p = CM_DB.state.photographers.find(x => x.id === r.photographerId);
              return `
                <article class="review-card">
                  <div class="stars" aria-label="${r.rating} out of 5 stars">${starsHtml(r.rating)}</div>
                  <h4>${esc(r.title)}</h4>
                  <p>“${esc(r.comment)}”</p>
                  <div class="review-author">
                    <strong>${esc(r.customerName)}</strong>
                    <span>for ${esc(p ? p.name : 'Studio')}</span>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function bindHomeEvents() {
    document.getElementById('heroSearchForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      AppState.filters.location = document.getElementById('hsLocation').value;
      AppState.filters.category = document.getElementById('hsCategory').value;
      AppState.filters.date = document.getElementById('hsDate').value;
      navigate('explore');
    });

    document.querySelectorAll('[data-quick-demo]').forEach(btn => {
      btn.addEventListener('click', () => demoSignIn(btn.dataset.quickDemo));
    });

    document.querySelectorAll('[data-explore-attire]').forEach(btn => {
      btn.addEventListener('click', () => {
        const att = CM_DB.ATTIRE_STYLES.find(a => a.id === btn.dataset.exploreAttire);
        if (att) {
          AppState.selectedAttire = att.name;
          AppState.filters.attire = att.name;
          AppState.filters.category = att.category;
          navigate('explore');
        }
      });
    });

    bindCardAndGalleryEvents(CM_DB.state.portfolio.slice(0, 9));
  }

  /* ------------------------------------------------------------------------
     ATTIRE CARD & DEDICATED STYLING / PURPOSES VIEW
     ------------------------------------------------------------------------ */
  function renderAttireCard(att) {
    return `
      <article class="attire-card">
        <div class="attire-card-media">
          <img src="${esc(att.image)}" alt="${esc(att.name)}" loading="lazy" />
          <span class="attire-mood-pill">${esc(att.mood)}</span>
        </div>
        <div class="attire-card-body">
          <h3>${esc(att.name)}</h3>
          <p class="attire-fabrics">${esc(att.fabrics)}</p>
          <div class="swatch-row" aria-label="Color palette swatches">
            ${att.palette.map((hex, i) => `<span class="swatch-dot" style="background:${hex}" title="${esc((att.paletteLabels || [])[i] || hex)}"></span>`).join('')}
            <span class="swatch-caption">Palette</span>
          </div>
          <p class="attire-note">${esc(att.note)}</p>
          <div class="attire-card-footer">
            <span class="tag">${esc(att.category)}</span>
            <button class="btn btn-outline btn-sm" data-explore-attire="${esc(att.id)}">Match Studio →</button>
          </div>
        </div>
      </article>
    `;
  }

  function renderStylingView() {
    return `
      <div class="page-banner">
        <div class="container">
          <div class="ornament-divider">Lookbook &amp; Styling Guide</div>
          <h1>Varieties, <em>attires</em> &amp; occasion purposes</h1>
          <p>Select your wardrobe palette or celebration purpose to match with specialized editorial studios—or pre-fill your styling direction right into your booking.</p>
        </div>
      </div>

      <section class="section" style="padding-top:44px">
        <div class="container">
          <div class="section-head">
            <div>
              <p class="section-eyebrow">Wardrobe Direction</p>
              <h2 class="section-title">8 curated <em>attire</em> collections</h2>
              <p class="section-sub">Each collection features harmonious fabric notes, color swatches, and matched lighting aesthetics.</p>
            </div>
          </div>

          <div class="attire-grid">
            ${CM_DB.ATTIRE_STYLES.map(renderAttireCard).join('')}
          </div>
        </div>
      </section>

      <section class="section section-soft">
        <div class="container">
          <div class="section-head">
            <div>
              <p class="section-eyebrow">Celebration Types</p>
              <h2 class="section-title">10 bespoke session <em>purposes</em></h2>
              <p class="section-sub">Click any occasion to browse photographers curated specifically for that ritual, light, and mood.</p>
            </div>
          </div>

          <div class="purpose-grid">
            ${CM_DB.PURPOSES.map((pur, idx) => `
              <article class="purpose-card">
                <div class="purpose-num">${String(idx + 1).padStart(2, '0')}</div>
                <div class="purpose-body">
                  <h3>${esc(pur.name)}</h3>
                  <p>${esc(pur.tagline)}</p>
                  <div class="purpose-meta">
                    <span class="badge badge-accent">${esc(pur.category)}</span>
                    <span class="tag">Light: ${esc(pur.bestTime)}</span>
                    <span class="aesthetic-tag">Attire: ${esc(pur.attireHint)}</span>
                  </div>
                </div>
                <button class="btn btn-primary btn-sm" data-explore-purpose="${esc(pur.id)}" style="align-self:center;flex-shrink:0">Explore →</button>
              </article>
            `).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function bindStylingEvents() {
    document.querySelectorAll('[data-explore-attire]').forEach(btn => {
      btn.addEventListener('click', () => {
        const att = CM_DB.ATTIRE_STYLES.find(a => a.id === btn.dataset.exploreAttire);
        if (att) {
          AppState.selectedAttire = att.name;
          AppState.filters.attire = att.name;
          AppState.filters.category = att.category;
          toast(`Showing studios curated for ${att.name}`, 'info');
          navigate('explore');
        }
      });
    });

    document.querySelectorAll('[data-explore-purpose]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pur = CM_DB.PURPOSES.find(x => x.id === btn.dataset.explorePurpose);
        if (pur) {
          AppState.selectedPurpose = pur.name;
          AppState.selectedAttire = pur.attireHint;
          AppState.filters.category = pur.category;
          AppState.filters.attire = '';
          toast(`Pre-selected purpose: ${pur.name}`, 'info');
          navigate('explore');
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     PHOTOGRAPHER CARD
     ------------------------------------------------------------------------ */
  function renderPhotographerCard(p) {
    const stats = CM_DB.getRatingStats(p.id);
    const user = getCurrentUser();
    const isFav = user && Array.isArray(user.favorites) && user.favorites.includes(p.id);
    const dateFiltered = AppState.filters.date;
    const isAvailOnDate = dateFiltered ? CM_DB.isDateAvailable(p.id, dateFiltered) : null;

    return `
      <article class="photo-card">
        <div class="photo-card-cover" data-view-photographer="${esc(p.id)}">
          <img src="${esc(p.coverImage)}" alt="${esc(p.studioName)} photography sample" loading="lazy" />
          <div class="card-badge-top">
            <span class="glass-pill glass-pill-verified">✓ Verified</span>
            <span class="glass-pill">${esc(p.location)}</span>
            ${dateFiltered ? (isAvailOnDate ? '<span class="glass-pill" style="background:rgba(34,102,61,0.88)">Available</span>' : '<span class="glass-pill" style="background:rgba(158,52,38,0.88)">Booked</span>') : ''}
          </div>
          <button class="fav-btn ${isFav ? 'active' : ''}" data-toggle-fav="${esc(p.id)}" title="${isFav ? 'Remove from saved' : 'Save photographer'}" aria-label="Save photographer">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
          </button>
        </div>

        <div class="photo-card-body">
          <div class="photographer-meta-row">
            ${avatarHtml(p.avatar, p.name)}
            <div>
              <h3 class="photographer-name">${esc(p.name)}</h3>
              <p class="photographer-studio">${esc(p.studioName)} · ${p.experienceYears} yrs</p>
            </div>
            <div class="rating-inline">
              <span class="star">★</span>
              <span>${stats.avg}</span>
              <span class="count">(${stats.count})</span>
            </div>
          </div>

          <p class="photographer-bio-short">${esc(p.bio)}</p>

          <div class="tag-row">
            ${p.aestheticTone ? `<span class="aesthetic-tag">✦ ${esc(p.aestheticTone)}</span>` : ''}
            ${(p.categories || []).slice(0, 2).map(c => `<span class="tag">${esc(c)}</span>`).join('')}
          </div>

          <div class="photo-card-footer">
            <div class="price-block">
              <span>Starting from</span>
              <strong>${formatINR(p.startingPrice)}</strong>
            </div>
            <div class="actions-row">
              <button class="btn btn-outline btn-sm" data-view-photographer="${esc(p.id)}">Portfolio</button>
              <button class="btn btn-primary btn-sm" data-book-photographer="${esc(p.id)}">Book</button>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  function renderGalleryItem(item, index, scope) {
    const p = CM_DB.state.photographers.find(x => x.id === item.photographerId);
    return `
      <div class="gallery-item" data-lightbox-idx="${index}" data-lightbox-scope="${scope}">
        <img src="${esc(item.imageUrl)}" alt="${esc(item.title)}" loading="lazy" />
        <div class="gallery-overlay">
          <span class="cat">${esc(item.category)} · ${esc(item.location)}</span>
          <h4>${esc(item.title)}</h4>
          <p>by ${esc(p ? p.name : 'Studio')}</p>
        </div>
      </div>
    `;
  }

  function bindCardAndGalleryEvents(galleryItems) {
    document.querySelectorAll('[data-view-photographer]').forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-toggle-fav]')) return;
        openPhotographerProfile(el.dataset.viewPhotographer);
      });
    });

    document.querySelectorAll('[data-book-photographer]').forEach(el => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        openBookingModal(el.dataset.bookPhotographer);
      });
    });

    document.querySelectorAll('[data-toggle-fav]').forEach(el => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFavorite(el.dataset.toggleFav);
      });
    });

    document.querySelectorAll('[data-lightbox-idx]').forEach(el => {
      el.addEventListener('click', () => {
        openLightbox(galleryItems, Number(el.dataset.lightboxIdx));
      });
    });
  }

  function toggleFavorite(photographerId) {
    const user = getCurrentUser();
    if (!user) {
      toast('Please sign in to save your favorite photographers.', 'warn');
      openAuthModal('login');
      return;
    }
    if (!Array.isArray(user.favorites)) user.favorites = [];
    const idx = user.favorites.indexOf(photographerId);
    if (idx >= 0) {
      user.favorites.splice(idx, 1);
      toast('Removed from saved photographers.', 'info');
    } else {
      user.favorites.push(photographerId);
      toast('Saved to your favorites!', 'ok');
    }
    CM_DB.save();
    AWSService.dbEvent('UpdateItem', 'CM_Users', `favorites updated for ${user.email}`);
    renderMain();
  }

  /* ------------------------------------------------------------------------
     EXPLORE VIEW (Search & Filter Photographers)
     ------------------------------------------------------------------------ */
  function getFilteredPhotographers() {
    const f = AppState.filters;
    return CM_DB.state.photographers.filter(p => {
      if (p.approvalStatus !== 'approved') return false;
      if (f.location && p.location !== f.location) return false;
      if (f.category && !(p.categories || []).includes(f.category)) return false;
      if (f.attire && !(p.attireStyles || []).includes(f.attire)) return false;
      if (f.maxPrice && p.startingPrice > Number(f.maxPrice)) return false;
      if (f.minRating) {
        const stats = CM_DB.getRatingStats(p.id);
        if (stats.avg < Number(f.minRating)) return false;
      }
      if (f.query) {
        const q = f.query.toLowerCase();
        const hay = `${p.name} ${p.studioName} ${p.location} ${p.bio} ${(p.categories || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => {
      if (f.date) {
        const aAvail = CM_DB.isDateAvailable(a.id, f.date) ? 1 : 0;
        const bAvail = CM_DB.isDateAvailable(b.id, f.date) ? 1 : 0;
        if (bAvail !== aAvail) return bAvail - aAvail;
      }
      return CM_DB.getRatingStats(b.id).avg - CM_DB.getRatingStats(a.id).avg;
    });
  }

  function renderExploreView() {
    const f = AppState.filters;
    const list = getFilteredPhotographers();

    return `
      <div class="page-banner">
        <div class="container">
          <p class="section-eyebrow">Directory</p>
          <h1>Discover verified <em>photographers</em></h1>
          <p>Search by city, photography style, budget, rating, and real-time event date availability.</p>
        </div>
      </div>

      <section class="section" style="padding-top:36px">
        <div class="container">
          <div class="filter-panel">
            <form class="filter-grid" id="exploreFilterForm">
              <div class="field">
                <label for="fQuery">Search</label>
                <input class="input" id="fQuery" type="text" placeholder="Name, studio, or keyword..." value="${esc(f.query)}" />
              </div>
              <div class="field">
                <label for="fLocation">Location</label>
                <select class="select" id="fLocation">
                  <option value="">All Cities</option>
                  ${CM_DB.LOCATIONS.map(loc => `<option value="${esc(loc)}" ${f.location === loc ? 'selected' : ''}>${esc(loc)}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label for="fCategory">Category</label>
                <select class="select" id="fCategory">
                  <option value="">All Categories</option>
                  ${CM_DB.CATEGORIES.map(c => `<option value="${esc(c)}" ${f.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label for="fMaxPrice">Max Starting Price</label>
                <select class="select" id="fMaxPrice">
                  <option value="">Any Budget</option>
                  <option value="20000" ${f.maxPrice === '20000' ? 'selected' : ''}>Up to ₹20,000</option>
                  <option value="35000" ${f.maxPrice === '35000' ? 'selected' : ''}>Up to ₹35,000</option>
                  <option value="50000" ${f.maxPrice === '50000' ? 'selected' : ''}>Up to ₹50,000</option>
                </select>
              </div>
              <div class="field">
                <label for="fDate">Event Date</label>
                <input class="input" id="fDate" type="date" min="${CM_DB.offsetDate(0)}" value="${esc(f.date)}" />
              </div>
              <button type="button" class="btn btn-outline" id="btnResetFilters" style="height:44px">Reset</button>
            </form>
          </div>

          <div class="category-strip">
            <button class="chip ${!f.category ? 'active' : ''}" data-cat-chip="">All Styles</button>
            ${CM_DB.CATEGORIES.map(c => `<button class="chip ${f.category === c ? 'active' : ''}" data-cat-chip="${esc(c)}">${esc(c)}</button>`).join('')}
          </div>

          <div class="results-meta">
            <span>Showing <strong>${list.length}</strong> verified photographer${list.length === 1 ? '' : 's'}${f.attire ? ` · styled for <strong>${esc(f.attire)}</strong>` : ''}${(!f.attire && AppState.selectedPurpose) ? ` · purpose: <strong>${esc(AppState.selectedPurpose)}</strong>` : ''}${f.date ? ` · availability checked for <strong>${esc(formatDate(f.date))}</strong>` : ''}</span>
            ${(f.attire || AppState.selectedPurpose) ? `<button class="btn btn-ghost btn-sm" id="btnClearStyleBadge">Clear Styling Selection ×</button>` : ''}
          </div>

          ${list.length ? `
            <div class="photographers-grid">
              ${list.map(renderPhotographerCard).join('')}
            </div>
          ` : `
            <div class="empty-state">
              <h3>No photographers matched your filters</h3>
              <p>Try widening your city, budget, or category filters to explore more approved studios.</p>
              <button class="btn btn-primary" id="btnEmptyReset">Clear All Filters</button>
            </div>
          `}
        </div>
      </section>
    `;
  }

  function bindExploreEvents() {
    const syncAndRender = () => {
      AppState.filters.query = document.getElementById('fQuery').value.trim();
      AppState.filters.location = document.getElementById('fLocation').value;
      AppState.filters.category = document.getElementById('fCategory').value;
      AppState.filters.maxPrice = document.getElementById('fMaxPrice').value;
      AppState.filters.date = document.getElementById('fDate').value;
      renderMain();
    };

    ['fLocation', 'fCategory', 'fMaxPrice', 'fDate'].forEach(id => {
      document.getElementById(id)?.addEventListener('change', syncAndRender);
    });

    let searchTimer;
    document.getElementById('fQuery')?.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(syncAndRender, 240);
    });

    document.querySelectorAll('[data-cat-chip]').forEach(btn => {
      btn.addEventListener('click', () => {
        AppState.filters.category = btn.dataset.catChip;
        renderMain();
      });
    });

    const reset = () => {
      AppState.filters = { query: '', location: '', category: '', attire: '', maxPrice: '', minRating: '', date: '' };
      AppState.selectedAttire = '';
      AppState.selectedPurpose = '';
      renderMain();
    };
    document.getElementById('btnResetFilters')?.addEventListener('click', reset);
    document.getElementById('btnEmptyReset')?.addEventListener('click', reset);
    document.getElementById('btnClearStyleBadge')?.addEventListener('click', () => {
      AppState.filters.attire = '';
      AppState.selectedAttire = '';
      AppState.selectedPurpose = '';
      renderMain();
    });

    bindCardAndGalleryEvents(CM_DB.state.portfolio);
  }

  /* ------------------------------------------------------------------------
     PORTFOLIOS GALLERY VIEW
     ------------------------------------------------------------------------ */
  function renderPortfoliosView() {
    const cat = AppState.portfolioFilter;
    const approvedIds = new Set(CM_DB.state.photographers.filter(p => p.approvalStatus === 'approved').map(p => p.id));
    const items = CM_DB.state.portfolio.filter(it => {
      if (!approvedIds.has(it.photographerId)) return false;
      return cat === 'All' || it.category === cat;
    });

    return `
      <div class="page-banner">
        <div class="container">
          <p class="section-eyebrow">Editorial Gallery</p>
          <h1>Curated <em>portfolio</em> showcase</h1>
          <p>Click any photograph to open the full-screen lightbox viewer and inspect the studio behind the lens.</p>
        </div>
      </div>

      <section class="section" style="padding-top:36px">
        <div class="container">
          <div class="category-strip">
            ${['All', ...CM_DB.CATEGORIES].map(c => `<button class="chip ${cat === c ? 'active' : ''}" data-pf-chip="${esc(c)}">${esc(c)}</button>`).join('')}
          </div>

          ${items.length ? `
            <div class="gallery-grid">
              ${items.map((it, idx) => renderGalleryItem(it, idx, 'gallery')).join('')}
            </div>
          ` : `
            <div class="empty-state">
              <h3>No images in this category yet</h3>
              <p>Select another category or ask photographers to upload fresh portfolio work.</p>
            </div>
          `}
        </div>
      </section>
    `;
  }

  function bindPortfolioEvents() {
    const approvedIds = new Set(CM_DB.state.photographers.filter(p => p.approvalStatus === 'approved').map(p => p.id));
    const items = CM_DB.state.portfolio.filter(it =>
      approvedIds.has(it.photographerId) && (AppState.portfolioFilter === 'All' || it.category === AppState.portfolioFilter)
    );
    document.querySelectorAll('[data-pf-chip]').forEach(btn => {
      btn.addEventListener('click', () => {
        AppState.portfolioFilter = btn.dataset.pfChip;
        renderMain();
      });
    });
    bindCardAndGalleryEvents(items);
  }

  /* ------------------------------------------------------------------------
     AWS CLOUD ARCHITECTURE VIEW
     ------------------------------------------------------------------------ */
  function renderAwsView() {
    const logs = AWSService.getLogs();
    return `
      <div class="page-banner">
        <div class="container">
          <p class="section-eyebrow">Cloud Infrastructure</p>
          <h1>AWS-powered <em>architecture</em></h1>
          <p>Designed for serverless scale, fast global image delivery, and zero-ops reliability using Amazon Web Services. Currently running in <strong>${AWSService.config.demoMode ? 'Local Demo Simulation' : 'Live AWS Mode'}</strong>.</p>
        </div>
      </div>

      <section class="section" style="padding-top:36px">
        <div class="container">
          <div class="aws-diagram-box">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;flex-wrap:wrap;gap:10px">
              <h3 style="font-size:1.5rem;color:#FAF8F5">Serverless Request &amp; Media Flow (${esc(AWSService.config.region)})</h3>
              <span class="aws-status-chip"><span class="status-dot"></span>All Services Ready</span>
            </div>
            <div class="aws-flow">
              <div class="aws-node"><strong>CloudFront + S3</strong><span>Static SPA &amp; Portfolio CDN</span></div>
              <span class="aws-arrow">→</span>
              <div class="aws-node"><strong>Amazon Cognito</strong><span>JWT Auth · 3 User Groups</span></div>
              <span class="aws-arrow">→</span>
              <div class="aws-node"><strong>API Gateway + Lambda</strong><span>REST Handlers &amp; Presigning</span></div>
              <span class="aws-arrow">→</span>
              <div class="aws-node"><strong>Amazon DynamoDB</strong><span>Users, Profiles, Bookings</span></div>
              <span class="aws-arrow">→</span>
              <div class="aws-node"><strong>SES &amp; SNS</strong><span>Instant Booking Alerts</span></div>
            </div>
          </div>

          <div class="aws-grid" style="margin-bottom:36px">
            <div class="aws-card">
              <span class="aws-service-tag">Storage &amp; CDN</span>
              <h3>Amazon S3 &amp; CloudFront</h3>
              <p>Hosts the responsive web app and serves high-resolution photography portfolios globally via presigned upload URLs and Origin Access Control (OAC).</p>
            </div>
            <div class="aws-card">
              <span class="aws-service-tag">Authentication</span>
              <h3>Amazon Cognito</h3>
              <p>Handles secure customer and photographer registration, email verification, JWT sessions, and role groups (<code>Admin</code>, <code>Customer</code>, <code>Photographer</code>).</p>
            </div>
            <div class="aws-card">
              <span class="aws-service-tag">Database</span>
              <h3>Amazon DynamoDB</h3>
              <p>Single-digit millisecond NoSQL tables: <code>CM_Users</code>, <code>CM_Photographers</code>, <code>CM_Portfolio</code>, <code>CM_Bookings</code>, and <code>CM_Reviews</code>.</p>
            </div>
            <div class="aws-card">
              <span class="aws-service-tag">Compute</span>
              <h3>API Gateway &amp; Lambda</h3>
              <p>Serverless Node.js handlers included in <code>aws/lambda/</code> validate availability, prevent double bookings, manage approvals, and issue S3 presigned URLs.</p>
            </div>
            <div class="aws-card">
              <span class="aws-service-tag">Notifications</span>
              <h3>Amazon SES &amp; SNS</h3>
              <p>Dispatches transactional booking confirmations, photographer request alerts, cancellation updates, and admin approval emails automatically.</p>
            </div>
            <div class="aws-card">
              <span class="aws-service-tag">IaC Deployment</span>
              <h3>AWS SAM Template</h3>
              <p>Ready-to-deploy CloudFormation/SAM template in <code>aws/template.yaml</code> provisions every table, bucket, API route, and IAM policy in one command.</p>
            </div>
          </div>

          <div class="panel">
            <div class="panel-head">
              <div>
                <h3>Live Simulated AWS Activity Stream</h3>
                <p class="form-help">Every login, search, S3 image upload, booking, approval, and review in this session logs below.</p>
              </div>
              <button class="btn btn-outline btn-sm" id="btnClearAwsLogs">Clear Stream</button>
            </div>
            <div class="aws-log-panel">
              ${logs.length ? logs.map(l => `
                <div class="aws-log-row">
                  <span class="aws-log-time">${esc(l.time)}</span>
                  <span class="aws-log-svc">${esc(l.service)}</span>
                  <span>${esc(l.message)}</span>
                </div>
              `).join('') : '<div style="color:#9C9488">No activity recorded yet.</div>'}
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function bindAwsEvents() {
    document.getElementById('btnClearAwsLogs')?.addEventListener('click', () => {
      AWSService.clearLogs();
      renderMain();
      toast('Activity log cleared.', 'info');
    });
  }

  /* ------------------------------------------------------------------------
     AUTH MODAL (Sign In / Customer Register / Photographer Register)
     ------------------------------------------------------------------------ */
  function openAuthModal(initialTab = 'login') {
    let tab = initialTab;
    const render = () => {
      openModal(`
        <h2 class="modal-title">${tab === 'login' ? 'Welcome back' : tab === 'register-photographer' ? 'Join as a Photographer' : 'Create your account'}</h2>
        <p class="modal-subtitle">${tab === 'login'
          ? 'Sign in via Amazon Cognito simulation to access your bookings, studio, or admin console.'
          : tab === 'register-photographer'
            ? 'Submit your studio profile. Admin approves new photographers before listing publicly.'
            : 'Discover photographers, check live calendars, and book unforgettable sessions.'}</p>

        <div class="tab-bar">
          <button class="tab-btn ${tab === 'login' ? 'active' : ''}" data-auth-tab="login">Sign In</button>
          <button class="tab-btn ${tab === 'register' ? 'active' : ''}" data-auth-tab="register">Customer Sign Up</button>
          <button class="tab-btn ${tab === 'register-photographer' ? 'active' : ''}" data-auth-tab="register-photographer">Photographer</button>
        </div>

        ${tab === 'login' ? `
          <form id="loginForm" class="form-grid">
            <div class="field full">
              <label for="loginEmail">Email Address</label>
              <input class="input" type="email" id="loginEmail" required placeholder="you@example.com" />
            </div>
            <div class="field full">
              <label for="loginPass">Password</label>
              <input class="input" type="password" id="loginPass" required placeholder="Enter password" />
            </div>
            <div class="full">
              <button type="submit" class="btn btn-primary btn-block btn-lg">Sign In</button>
            </div>
          </form>

          <div class="demo-box">
            <p>Instant Demo Access (One Click)</p>
            <div class="demo-btns">
              <button class="btn btn-outline btn-sm" data-demo-login="customer">Customer</button>
              <button class="btn btn-outline btn-sm" data-demo-login="photographer">Photographer</button>
              <button class="btn btn-outline btn-sm" data-demo-login="admin">Admin</button>
            </div>
          </div>
        ` : tab === 'register' ? `
          <form id="registerCustomerForm" class="form-grid">
            <div class="field">
              <label for="rcName">Full Name</label>
              <input class="input" id="rcName" required placeholder="Aarav Mehta" />
            </div>
            <div class="field">
              <label for="rcPhone">Phone Number</label>
              <input class="input" id="rcPhone" required placeholder="+91 98450 00000" />
            </div>
            <div class="field full">
              <label for="rcEmail">Email Address</label>
              <input class="input" type="email" id="rcEmail" required placeholder="aarav@example.com" />
            </div>
            <div class="field">
              <label for="rcLocation">City</label>
              <select class="select" id="rcLocation">
                ${CM_DB.LOCATIONS.map(l => `<option value="${esc(l)}">${esc(l)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="rcPass">Password</label>
              <input class="input" type="password" id="rcPass" minlength="6" required placeholder="Min. 6 characters" />
            </div>
            <div class="full">
              <button type="submit" class="btn btn-accent btn-block btn-lg">Create Customer Account</button>
            </div>
          </form>
        ` : `
          <form id="registerPhotoForm" class="form-grid">
            <div class="field">
              <label for="rpName">Your Full Name</label>
              <input class="input" id="rpName" required placeholder="Ishaan Verma" />
            </div>
            <div class="field">
              <label for="rpStudio">Studio Name</label>
              <input class="input" id="rpStudio" required placeholder="Lumen Frame Studio" />
            </div>
            <div class="field">
              <label for="rpEmail">Email Address</label>
              <input class="input" type="email" id="rpEmail" required placeholder="ishaan@studio.in" />
            </div>
            <div class="field">
              <label for="rpPhone">Phone Number</label>
              <input class="input" id="rpPhone" required placeholder="+91 98450 12345" />
            </div>
            <div class="field">
              <label for="rpLocation">Primary City</label>
              <select class="select" id="rpLocation">
                ${CM_DB.LOCATIONS.map(l => `<option value="${esc(l)}">${esc(l)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="rpPrice">Starting Price (₹)</label>
              <input class="input" type="number" id="rpPrice" min="5000" step="500" value="25000" required />
            </div>
            <div class="field">
              <label for="rpCategory">Primary Category</label>
              <select class="select" id="rpCategory">
                ${CM_DB.CATEGORIES.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="rpPass">Password</label>
              <input class="input" type="password" id="rpPass" minlength="6" required placeholder="Min. 6 characters" />
            </div>
            <div class="field full">
              <label for="rpBio">Short Bio &amp; Style</label>
              <textarea class="textarea" id="rpBio" required placeholder="Tell clients about your photography style, experience, and vision..."></textarea>
            </div>
            <div class="full">
              <button type="submit" class="btn btn-accent btn-block btn-lg">Submit Photographer Application</button>
              <p class="form-help" style="margin-top:8px;text-align:center">New studios start in <strong>Pending</strong> status until approved by Admin.</p>
            </div>
          </form>
        `}
      `);

      document.querySelectorAll('[data-auth-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
          tab = btn.dataset.authTab;
          render();
        });
      });

      document.querySelectorAll('[data-demo-login]').forEach(btn => {
        btn.addEventListener('click', () => {
          closeModal();
          demoSignIn(btn.dataset.demoLogin);
        });
      });

      document.getElementById('loginForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('loginEmail').value.trim().toLowerCase();
        const pass = document.getElementById('loginPass').value;
        const user = CM_DB.state.users.find(u => u.email.toLowerCase() === email && u.password === pass);
        if (!user) {
          toast('Invalid email or password. Try the demo buttons below.', 'err');
          return;
        }
        if (user.status === 'suspended') {
          toast('This account is suspended. Please contact the administrator.', 'err');
          return;
        }
        setSession(user.id);
        AWSService.authEvent('SignIn', user.email, user.role);
        closeModal();
        toast(`Welcome back, ${user.name}!`, 'ok');
        navigate('dashboard', { dashTab: 'overview' });
      });

      document.getElementById('registerCustomerForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('rcEmail').value.trim().toLowerCase();
        if (CM_DB.state.users.some(u => u.email.toLowerCase() === email)) {
          toast('An account with this email already exists.', 'err');
          return;
        }
        const newUser = {
          id: 'u-cust-' + Date.now(),
          role: 'customer',
          name: document.getElementById('rcName').value.trim(),
          email,
          password: document.getElementById('rcPass').value,
          phone: document.getElementById('rcPhone').value.trim(),
          location: document.getElementById('rcLocation').value,
          status: 'active',
          joinedAt: CM_DB.offsetDate(0),
          favorites: []
        };
        CM_DB.state.users.push(newUser);
        CM_DB.save();
        setSession(newUser.id);
        AWSService.authEvent('SignUp', email, 'customer');
        AWSService.dbEvent('PutItem', 'CM_Users', newUser.id);
        AWSService.notify('SES', email, 'Welcome to Capturing Moments!');
        closeModal();
        toast('Account created! Start discovering photographers.', 'ok');
        navigate('explore');
      });

      document.getElementById('registerPhotoForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('rpEmail').value.trim().toLowerCase();
        if (CM_DB.state.users.some(u => u.email.toLowerCase() === email)) {
          toast('An account with this email already exists.', 'err');
          return;
        }
        const uid = 'u-photo-' + Date.now();
        const pid = 'p-' + Date.now();
        const name = document.getElementById('rpName').value.trim();
        const cat = document.getElementById('rpCategory').value;
        const startPrice = Number(document.getElementById('rpPrice').value) || 25000;

        CM_DB.state.users.push({
          id: uid,
          role: 'photographer',
          photographerId: pid,
          name,
          email,
          password: document.getElementById('rpPass').value,
          phone: document.getElementById('rpPhone').value.trim(),
          location: document.getElementById('rpLocation').value,
          status: 'active',
          joinedAt: CM_DB.offsetDate(0),
          favorites: []
        });

        CM_DB.state.photographers.push({
          id: pid,
          userId: uid,
          name,
          studioName: document.getElementById('rpStudio').value.trim(),
          email,
          phone: document.getElementById('rpPhone').value.trim(),
          location: document.getElementById('rpLocation').value,
          avatar: '',
          coverImage: 'assets/images/wedding-2.jpg',
          bio: document.getElementById('rpBio').value.trim(),
          experienceYears: 3,
          languages: ['English', 'Hindi'],
          gear: 'Professional Full-Frame Mirrorless Kit',
          categories: [cat],
          startingPrice: startPrice,
          approvalStatus: 'pending',
          featured: false,
          responseTime: '< 4 hrs',
          blockedDates: [],
          packages: [
            {
              id: 'pkg-' + Date.now(),
              name: 'Essential ' + cat,
              category: cat,
              price: startPrice,
              duration: '4 Hours',
              deliverables: '120 edited high-resolution photos',
              features: ['Lead photographer', 'Private cloud gallery', '10-day delivery']
            }
          ]
        });

        CM_DB.save();
        setSession(uid);
        AWSService.authEvent('SignUp', email, 'photographer');
        AWSService.dbEvent('PutItem', 'CM_Photographers', `${pid} (status=pending)`);
        AWSService.notify('SNS', 'admin@capturingmoments.aws', `New photographer pending approval: ${name}`);
        closeModal();
        toast('Application submitted! Admin will review your studio shortly.', 'ok');
        navigate('dashboard', { dashTab: 'overview' });
      });
    };

    render();
  }

  function demoSignIn(role) {
    const targetEmail = role === 'admin'
      ? 'admin@capturingmoments.aws'
      : role === 'photographer'
        ? 'arjun@lenscraft.in'
        : 'priya@example.com';
    const user = CM_DB.state.users.find(u => u.email === targetEmail);
    if (!user) return;
    setSession(user.id);
    AWSService.authEvent('DemoSignIn', user.email, user.role);
    toast(`Signed in as ${user.name} (${role}).`, 'ok');
    navigate('dashboard', { dashTab: 'overview' });
  }

  /* ------------------------------------------------------------------------
     PHOTOGRAPHER PROFILE MODAL (Portfolio, Packages, Calendar, Reviews)
     ------------------------------------------------------------------------ */
  function openPhotographerProfile(photographerId, activeTab = 'portfolio') {
    const p = CM_DB.state.photographers.find(x => x.id === photographerId);
    if (!p) return;
    AppState.profileModalId = photographerId;
    AppState.profileTab = activeTab;
    const stats = CM_DB.getRatingStats(p.id);
    const portfolio = CM_DB.state.portfolio.filter(it => it.photographerId === p.id);
    const reviews = CM_DB.state.reviews.filter(r => r.photographerId === p.id);

    openModal(`
      <div class="profile-modal-hero">
        <img class="profile-cover-lg" src="${esc(p.coverImage)}" alt="${esc(p.studioName)}" />
        <div class="profile-info-col">
          <div style="display:flex;align-items:center;gap:12px">
            ${avatarHtml(p.avatar, p.name)}
            <div>
              <h2 style="font-size:2rem;line-height:1.05">${esc(p.name)}</h2>
              <p class="form-help">${esc(p.studioName)} · ${esc(p.location)}</p>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${statusBadge(p.approvalStatus)}
            <span class="badge badge-accent">Replies ${esc(p.responseTime || '< 3 hrs')}</span>
          </div>
          <p style="font-size:0.88rem;color:var(--ink-secondary)">${esc(p.bio)}</p>
          <div class="profile-stats-mini">
            <div><strong>★ ${stats.avg}</strong><span>${stats.count} Reviews</span></div>
            <div><strong>${p.experienceYears} yrs</strong><span>Experience</span></div>
            <div><strong>${formatINR(p.startingPrice)}</strong><span>Starting</span></div>
          </div>
          <p class="form-help"><strong>Gear:</strong> ${esc(p.gear || 'Full-frame professional kit')}</p>
          <p class="form-help"><strong>Languages:</strong> ${esc((p.languages || ['English']).join(', '))}</p>
          ${(p.attireStyles || []).length ? `<div class="tag-row" style="margin:2px 0 6px">${p.aestheticTone ? `<span class="aesthetic-tag">✦ ${esc(p.aestheticTone)}</span>` : ''}${p.attireStyles.map(a => `<span class="tag">${esc(a)}</span>`).join('')}</div>` : ''}
          ${p.approvalStatus === 'approved' ? `
            <div class="actions-row" style="margin-top:auto">
              <button class="btn btn-accent btn-block" id="btnProfileBook">Book a Session with ${esc(p.name.split(' ')[0])}</button>
            </div>
          ` : ''}
        </div>
      </div>

      <div class="tab-bar">
        <button class="tab-btn ${activeTab === 'portfolio' ? 'active' : ''}" data-ptab="portfolio">Portfolio (${portfolio.length})</button>
        <button class="tab-btn ${activeTab === 'packages' ? 'active' : ''}" data-ptab="packages">Packages (${(p.packages || []).length})</button>
        <button class="tab-btn ${activeTab === 'availability' ? 'active' : ''}" data-ptab="availability">Availability</button>
        <button class="tab-btn ${activeTab === 'reviews' ? 'active' : ''}" data-ptab="reviews">Reviews (${reviews.length})</button>
      </div>

      <div id="profileTabContent">
        ${activeTab === 'portfolio' ? (
          portfolio.length ? `
            <div class="gallery-grid" style="grid-template-columns:repeat(2,1fr)">
              ${portfolio.map((it, i) => `
                <div class="gallery-item" data-pf-lb="${i}">
                  <img src="${esc(it.imageUrl)}" alt="${esc(it.title)}" />
                  <div class="gallery-overlay" style="opacity:1;padding:12px">
                    <span class="cat">${esc(it.category)}</span>
                    <h4 style="font-size:1.1rem">${esc(it.title)}</h4>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : '<p class="form-help">No portfolio photographs uploaded yet.</p>'
        ) : activeTab === 'packages' ? `
          <div class="packages-grid">
            ${(p.packages || []).map(pkg => `
              <div class="package-card ${pkg.featured ? 'featured' : ''}">
                <span class="badge ${pkg.featured ? 'badge-accent' : 'badge-muted'}">${esc(pkg.category)}</span>
                <h4 style="font-size:1.35rem">${esc(pkg.name)}</h4>
                <div class="package-price">${formatINR(pkg.price)}</div>
                <p class="form-help">${esc(pkg.duration)} · ${esc(pkg.deliverables)}</p>
                <ul class="package-features">
                  ${(pkg.features || []).map(ft => `<li>${esc(ft)}</li>`).join('')}
                </ul>
                ${p.approvalStatus === 'approved' ? `<button class="btn ${pkg.featured ? 'btn-accent' : 'btn-outline'} btn-sm btn-block" data-book-pkg="${esc(pkg.id)}">Select Package</button>` : ''}
              </div>
            `).join('')}
          </div>
        ` : activeTab === 'availability' ? `
          <div id="profileCalMount"></div>
          <p class="form-help" style="margin-top:10px">Click any open date when booking to reserve your session. Blocked or booked dates cannot be double-booked.</p>
        ` : (
          reviews.length ? `
            <div style="display:flex;flex-direction:column;gap:14px">
              ${reviews.map(r => `
                <div class="review-card">
                  <div style="display:flex;justify-content:space-between;align-items:center">
                    <div class="stars">${starsHtml(r.rating)}</div>
                    <span class="form-help">${esc(formatDate(r.createdAt))}</span>
                  </div>
                  <h4>${esc(r.title)}</h4>
                  <p>“${esc(r.comment)}”</p>
                  <strong style="font-size:0.8rem">— ${esc(r.customerName)}</strong>
                </div>
              `).join('')}
            </div>
          ` : '<p class="form-help">No reviews yet. Be the first to book and review this studio!</p>'
        )}
      </div>
    `, 'lg');

    document.querySelectorAll('[data-ptab]').forEach(btn => {
      btn.addEventListener('click', () => openPhotographerProfile(photographerId, btn.dataset.ptab));
    });

    document.getElementById('btnProfileBook')?.addEventListener('click', () => openBookingModal(photographerId));

    document.querySelectorAll('[data-book-pkg]').forEach(btn => {
      btn.addEventListener('click', () => openBookingModal(photographerId, btn.dataset.bookPkg));
    });

    document.querySelectorAll('[data-pf-lb]').forEach(el => {
      el.addEventListener('click', () => openLightbox(portfolio, Number(el.dataset.pfLb)));
    });

    if (activeTab === 'availability') {
      renderCalendarWidget('profileCalMount', p.id, { mode: 'view' });
    }
  }

  /* ------------------------------------------------------------------------
     INTERACTIVE CALENDAR WIDGET (Reusable for View / Book / Photographer Edit)
     ------------------------------------------------------------------------ */
  function renderCalendarWidget(mountId, photographerId, opts = {}) {
    const mount = document.getElementById(mountId);
    const p = CM_DB.state.photographers.find(x => x.id === photographerId);
    if (!mount || !p) return;

    const year = AppState.calendarYear;
    const month = AppState.calendarMonth;
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthLabel = new Date(year, month, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    const todayStr = CM_DB.offsetDate(0);

    let cells = '';
    for (let i = 0; i < firstDay; i++) cells += '<div class="cal-day empty"></div>';

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const isPast = dateStr < todayStr;
      const isBlocked = (p.blockedDates || []).includes(dateStr);
      const isBooked = CM_DB.isDateBooked(p.id, dateStr);
      const isSelected = opts.selectedDate === dateStr;

      let cls = 'available';
      let title = 'Available';
      if (isPast) { cls = 'past'; title = 'Past date'; }
      else if (isBooked) { cls = 'booked'; title = 'Already booked'; }
      else if (isBlocked) { cls = 'blocked'; title = 'Unavailable / Blocked'; }
      if (isSelected) cls += ' selected';

      cells += `<button type="button" class="cal-day ${cls}" data-cal-date="${dateStr}" title="${title}" ${(isPast || (opts.mode === 'pick' && (isBlocked || isBooked))) ? 'disabled' : ''}>${d}</button>`;
    }

    mount.innerHTML = `
      <div class="calendar-wrap">
        <div class="cal-header">
          <button type="button" class="btn btn-outline btn-sm" id="${mountId}_prev">← Prev</button>
          <h4>${esc(monthLabel)}</h4>
          <button type="button" class="btn btn-outline btn-sm" id="${mountId}_next">Next →</button>
        </div>
        <div class="cal-grid">
          ${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(w => `<div class="cal-weekday">${w}</div>`).join('')}
          ${cells}
        </div>
        <div class="cal-legend">
          <span class="legend-item"><span class="legend-swatch swatch-avail"></span>Available</span>
          <span class="legend-item"><span class="legend-swatch swatch-booked"></span>Booked</span>
          <span class="legend-item"><span class="legend-swatch swatch-blocked"></span>Blocked</span>
        </div>
      </div>
    `;

    document.getElementById(`${mountId}_prev`)?.addEventListener('click', () => {
      AppState.calendarMonth--;
      if (AppState.calendarMonth < 0) { AppState.calendarMonth = 11; AppState.calendarYear--; }
      renderCalendarWidget(mountId, photographerId, opts);
    });
    document.getElementById(`${mountId}_next`)?.addEventListener('click', () => {
      AppState.calendarMonth++;
      if (AppState.calendarMonth > 11) { AppState.calendarMonth = 0; AppState.calendarYear++; }
      renderCalendarWidget(mountId, photographerId, opts);
    });

    if (opts.onSelect) {
      mount.querySelectorAll('[data-cal-date]:not([disabled])').forEach(btn => {
        btn.addEventListener('click', () => opts.onSelect(btn.dataset.calDate));
      });
    }
  }

  /* ------------------------------------------------------------------------
     BOOKING FLOW MODAL
     ------------------------------------------------------------------------ */
  function openBookingModal(photographerId, packageId = '') {
    const user = getCurrentUser();
    if (!user) {
      toast('Please sign in or create a customer account to book a session.', 'warn');
      openAuthModal('login');
      return;
    }
    if (user.role === 'photographer') {
      toast('Switch to a Customer account to book photography sessions.', 'warn');
      return;
    }
    const p = CM_DB.state.photographers.find(x => x.id === photographerId);
    if (!p || p.approvalStatus !== 'approved') return;

    let selectedPkg = (p.packages || []).find(pk => pk.id === packageId) || (p.packages || [])[0];
    let selectedDate = AppState.filters.date && CM_DB.isDateAvailable(p.id, AppState.filters.date)
      ? AppState.filters.date
      : '';

    const calcFee = (price) => Math.round(price * 0.03);

    const draw = () => {
      const fee = calcFee(selectedPkg.price);
      const total = selectedPkg.price + fee;
      openModal(`
        <h2 class="modal-title">Book <em>${esc(p.name)}</em></h2>
        <p class="modal-subtitle">${esc(p.studioName)} · ${esc(p.location)} — Choose your package, available date, and session details.</p>

        <form id="bookingForm" class="form-grid">
          <div class="field full">
            <label for="bkPackage">Select Package</label>
            <select class="select" id="bkPackage">
              ${(p.packages || []).map(pk => `<option value="${esc(pk.id)}" ${pk.id === selectedPkg.id ? 'selected' : ''}>${esc(pk.name)} — ${formatINR(pk.price)} (${esc(pk.duration)})</option>`).join('')}
            </select>
          </div>

          <div class="field full">
            <label>Choose an Available Date <span id="bkDateLabel" style="color:var(--accent-hover);text-transform:none">${selectedDate ? `— Selected: ${esc(formatDate(selectedDate))}` : '— Click a date below'}</span></label>
            <div id="bkCalMount"></div>
          </div>

          <div class="field">
            <label for="bkPurpose">Session Purpose / Occasion</label>
            <select class="select" id="bkPurpose">
              ${CM_DB.PURPOSES.map(pur => `<option value="${esc(pur.name)}" ${AppState.selectedPurpose === pur.name ? 'selected' : ''}>${esc(pur.name)}</option>`).join('')}
            </select>
          </div>

          <div class="field">
            <label for="bkAttire">Attire &amp; Styling Direction</label>
            <select class="select" id="bkAttire">
              ${CM_DB.ATTIRE_STYLES.map(att => `<option value="${esc(att.name)}" ${AppState.selectedAttire === att.name ? 'selected' : ''}>${esc(att.name)}</option>`).join('')}
            </select>
          </div>

          <div class="field">
            <label for="bkSlot">Preferred Time Slot</label>
            <select class="select" id="bkSlot">
              ${CM_DB.TIME_SLOTS.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}
            </select>
          </div>

          <div class="field">
            <label for="bkGuests">Expected Guests / Subjects</label>
            <input class="input" type="number" id="bkGuests" min="1" value="2" required />
          </div>

          <div class="field full">
            <label for="bkVenue">Venue / Shoot Location</label>
            <input class="input" id="bkVenue" required placeholder="e.g., ${esc(p.location)} — Venue Name or Address" />
          </div>

          <div class="field full">
            <label for="bkNotes">Vision &amp; Special Requests</label>
            <textarea class="textarea" id="bkNotes" placeholder="Share moodboard ideas, must-have shots, or schedule notes..."></textarea>
          </div>

          <div class="full price-summary-box">
            <div class="summary-row"><span>${esc(selectedPkg.name)} (${esc(selectedPkg.duration)})</span><span>${formatINR(selectedPkg.price)}</span></div>
            <div class="summary-row"><span>Platform &amp; Cloud Gallery Fee (3%)</span><span>${formatINR(fee)}</span></div>
            <div class="summary-row total"><span>Total Payable on Confirmation</span><span id="bkTotal">${formatINR(total)}</span></div>
          </div>

          <div class="full">
            <button type="submit" class="btn btn-accent btn-block btn-lg">Confirm Booking Request</button>
          </div>
        </form>
      `, 'lg');

      const mountBkCal = () => {
        renderCalendarWidget('bkCalMount', p.id, {
          mode: 'pick',
          selectedDate,
          onSelect: (dateStr) => {
            selectedDate = dateStr;
            document.getElementById('bkDateLabel').textContent = `— Selected: ${formatDate(dateStr)}`;
            mountBkCal();
          }
        });
      };
      mountBkCal();

      document.getElementById('bkPackage')?.addEventListener('change', (e) => {
        selectedPkg = (p.packages || []).find(pk => pk.id === e.target.value) || selectedPkg;
        draw();
      });

      document.getElementById('bookingForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!selectedDate) {
          toast('Please select an available date on the calendar.', 'warn');
          return;
        }
        if (!CM_DB.isDateAvailable(p.id, selectedDate)) {
          toast('That date is no longer available. Please choose another date.', 'err');
          return;
        }
        const bkId = CM_DB.generateBookingId();
        const feeNow = calcFee(selectedPkg.price);
        const booking = {
          id: bkId,
          customerId: user.id,
          customerName: user.name,
          customerEmail: user.email,
          customerPhone: user.phone || '+91 90000 00000',
          photographerId: p.id,
          photographerName: p.name,
          packageId: selectedPkg.id,
          packageName: selectedPkg.name,
          category: selectedPkg.category,
          eventDate: selectedDate,
          timeSlot: document.getElementById('bkSlot').value,
          purpose: document.getElementById('bkPurpose')?.value || selectedPkg.category,
          attireStyle: document.getElementById('bkAttire')?.value || 'Minimalist Ivory Editorial',
          location: document.getElementById('bkVenue').value.trim(),
          guests: Number(document.getElementById('bkGuests').value) || 1,
          price: selectedPkg.price,
          platformFee: feeNow,
          totalAmount: selectedPkg.price + feeNow,
          notes: document.getElementById('bkNotes').value.trim(),
          status: 'pending',
          createdAt: CM_DB.offsetDate(0),
          reviewed: false,
          photographerNote: ''
        };

        CM_DB.state.bookings.unshift(booking);
        CM_DB.save();
        AWSService.dbEvent('PutItem', 'CM_Bookings', `${bkId} (${p.name} · ${selectedDate})`);
        AWSService.notify('SES', user.email, `Booking Request Received: ${bkId}`);
        AWSService.notify('SNS', p.email, `New Booking Request ${bkId} from ${user.name}`);

        openModal(`
          <div style="text-align:center;padding:10px 0">
            <div style="width:62px;height:62px;border-radius:50%;background:var(--ok-bg);color:var(--ok-ink);display:inline-flex;align-items:center;justify-content:center;font-size:1.8rem;margin-bottom:16px">✓</div>
            <h2 class="modal-title" style="padding:0">Booking request <em>sent</em></h2>
            <p class="modal-subtitle">Confirmation ID: <strong>${esc(bkId)}</strong></p>
            <div class="price-summary-box" style="text-align:left;margin-bottom:22px">
              <div class="summary-row"><span>Photographer</span><strong>${esc(p.name)}</strong></div>
              <div class="summary-row"><span>Package</span><strong>${esc(booking.packageName)}</strong></div>
              <div class="summary-row"><span>Date</span><strong>${esc(formatDate(booking.eventDate))}</strong></div>
              <div class="summary-row"><span>Venue</span><strong>${esc(booking.location)}</strong></div>
              <div class="summary-row total"><span>Total</span><span>${formatINR(booking.totalAmount)}</span></div>
            </div>
            <p class="form-help" style="margin-bottom:20px">An AWS SES/SNS notification has been dispatched to ${esc(p.name)}. Track live approval inside your dashboard.</p>
            <div class="actions-row" style="justify-content:center">
              <button class="btn btn-outline" id="bkCloseBtn">Keep Browsing</button>
              <button class="btn btn-primary" id="bkTrackBtn">Track My Booking</button>
            </div>
          </div>
        `);
        document.getElementById('bkCloseBtn')?.addEventListener('click', closeModal);
        document.getElementById('bkTrackBtn')?.addEventListener('click', () => {
          closeModal();
          navigate('dashboard', { dashTab: 'bookings' });
        });
      });
    };

    draw();
  }

  /* ------------------------------------------------------------------------
     REVIEW MODAL
     ------------------------------------------------------------------------ */
  function openReviewModal(bookingId) {
    const b = CM_DB.state.bookings.find(x => x.id === bookingId);
    if (!b) return;
    let rating = 5;

    openModal(`
      <h2 class="modal-title">Rate your <em>session</em></h2>
      <p class="modal-subtitle">${esc(b.photographerName)} · ${esc(b.packageName)} (${esc(formatDate(b.eventDate))})</p>
      <form id="reviewForm" class="form-grid">
        <div class="field full">
          <label>Your Rating</label>
          <div class="star-picker" id="starPicker">
            ${[1, 2, 3, 4, 5].map(n => `<button type="button" class="star-pick-btn active" data-star="${n}">★</button>`).join('')}
          </div>
        </div>
        <div class="field full">
          <label for="revTitle">Headline</label>
          <input class="input" id="revTitle" required placeholder="e.g., Timeless storytelling & calm direction" />
        </div>
        <div class="field full">
          <label for="revComment">Your Review</label>
          <textarea class="textarea" id="revComment" required placeholder="Share what stood out about the photographer's craft, communication, and final photos..."></textarea>
        </div>
        <div class="full">
          <button type="submit" class="btn btn-accent btn-block btn-lg">Submit Verified Review</button>
        </div>
      </form>
    `);

    const updateStars = () => {
      document.querySelectorAll('#starPicker .star-pick-btn').forEach(btn => {
        btn.classList.toggle('active', Number(btn.dataset.star) <= rating);
      });
    };
    document.querySelectorAll('#starPicker .star-pick-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        rating = Number(btn.dataset.star);
        updateStars();
      });
    });

    document.getElementById('reviewForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const review = {
        id: 'rev-' + Date.now(),
        photographerId: b.photographerId,
        bookingId: b.id,
        customerId: b.customerId,
        customerName: b.customerName,
        rating,
        title: document.getElementById('revTitle').value.trim(),
        comment: document.getElementById('revComment').value.trim(),
        createdAt: CM_DB.offsetDate(0)
      };
      CM_DB.state.reviews.unshift(review);
      b.reviewed = true;
      CM_DB.save();
      AWSService.dbEvent('PutItem', 'CM_Reviews', `${review.id} (${rating}★ for ${b.photographerId})`);
      closeModal();
      toast('Thank you! Your review is now live.', 'ok');
      renderMain();
    });
  }

  /* ------------------------------------------------------------------------
     NOTIFICATIONS MODAL (Simulated SNS/SES Inbox)
     ------------------------------------------------------------------------ */
  function openNotificationsModal() {
    const logs = AWSService.getLogs().slice(0, 12);
    openModal(`
      <h2 class="modal-title">Alerts &amp; AWS <em>activity</em></h2>
      <p class="modal-subtitle">Recent SES/SNS notifications and simulated cloud events.</p>
      <div class="aws-log-panel" style="max-height:360px">
        ${logs.map(l => `
          <div class="aws-log-row">
            <span class="aws-log-time">${esc(l.time)}</span>
            <span class="aws-log-svc">${esc(l.service)}</span>
            <span>${esc(l.message)}</span>
          </div>
        `).join('')}
      </div>
    `);
  }

  /* ------------------------------------------------------------------------
     LIGHTBOX
     ------------------------------------------------------------------------ */
  function openLightbox(items, index) {
    if (!items || !items.length) return;
    AppState.lightboxItems = items;
    AppState.lightboxIndex = index;
    updateLightbox();
    document.getElementById('lightboxBackdrop').classList.remove('hidden');
  }

  function updateLightbox() {
    const item = AppState.lightboxItems[AppState.lightboxIndex];
    if (!item) return;
    const p = CM_DB.state.photographers.find(x => x.id === item.photographerId);
    document.getElementById('lightboxImg').src = item.imageUrl;
    document.getElementById('lightboxImg').alt = item.title;
    document.getElementById('lightboxTitle').textContent = item.title;
    document.getElementById('lightboxMeta').textContent = `${item.category} · ${item.location} · by ${p ? p.name : 'Studio'}${item.caption ? ' — ' + item.caption : ''}`;
    document.getElementById('lightboxBookBtn').onclick = () => {
      closeLightbox();
      if (p) openPhotographerProfile(p.id);
    };
  }

  function closeLightbox() {
    document.getElementById('lightboxBackdrop').classList.add('hidden');
  }

  /* ------------------------------------------------------------------------
     BOOTSTRAP & GLOBAL LISTENERS
     ------------------------------------------------------------------------ */
  function init() {
    // Delegate navigation & auth triggers
    document.body.addEventListener('click', (e) => {
      const navEl = e.target.closest('[data-nav]');
      if (navEl) {
        e.preventDefault();
        navigate(navEl.dataset.nav);
        return;
      }
      const authEl = e.target.closest('[data-open-auth]');
      if (authEl) {
        e.preventDefault();
        document.getElementById('mobileDrawer')?.classList.add('hidden');
        openAuthModal(authEl.dataset.openAuth);
        return;
      }
      const catEl = e.target.closest('[data-category-jump]');
      if (catEl) {
        e.preventDefault();
        AppState.filters.category = catEl.dataset.categoryJump;
        navigate('explore');
      }
    });

    // Mobile drawer
    document.getElementById('mobileMenuBtn')?.addEventListener('click', () => {
      document.getElementById('mobileDrawer')?.classList.toggle('hidden');
    });

    // Modal close
    document.getElementById('modalClose')?.addEventListener('click', closeModal);
    document.getElementById('modalBackdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'modalBackdrop') closeModal();
    });

    // Lightbox controls
    document.getElementById('lightboxClose')?.addEventListener('click', closeLightbox);
    document.getElementById('lightboxBackdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'lightboxBackdrop') closeLightbox();
    });
    document.getElementById('lightboxPrev')?.addEventListener('click', () => {
      AppState.lightboxIndex = (AppState.lightboxIndex - 1 + AppState.lightboxItems.length) % AppState.lightboxItems.length;
      updateLightbox();
    });
    document.getElementById('lightboxNext')?.addEventListener('click', () => {
      AppState.lightboxIndex = (AppState.lightboxIndex + 1) % AppState.lightboxItems.length;
      updateLightbox();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeLightbox();
        closeModal();
      } else if (!document.getElementById('lightboxBackdrop').classList.contains('hidden')) {
        if (e.key === 'ArrowLeft') document.getElementById('lightboxPrev').click();
        if (e.key === 'ArrowRight') document.getElementById('lightboxNext').click();
      }
    });

    window.addEventListener('scroll', () => {
      document.getElementById('siteHeader')?.classList.toggle('scrolled', window.scrollY > 12);
    });

    // Initial hash route
    const hash = window.location.hash.replace('#', '');
    if (['home', 'explore', 'styling', 'portfolios', 'aws', 'dashboard'].includes(hash)) {
      AppState.view = (hash === 'dashboard' && !getCurrentUser()) ? 'home' : hash;
    }

    renderHeader();
    renderMain();
  }

  // Export shared helpers to Dashboards module
  global.CM_App = {
    state: AppState,
    esc,
    formatINR,
    formatDate,
    initials,
    getCurrentUser,
    toast,
    statusBadge,
    starsHtml,
    avatarHtml,
    openModal,
    closeModal,
    navigate,
    renderHeader,
    renderMain,
    renderPhotographerCard,
    renderCalendarWidget,
    openPhotographerProfile,
    openBookingModal,
    openReviewModal,
    openLightbox,
    toggleFavorite,
    handleLogout
  };

  document.addEventListener('DOMContentLoaded', init);
})(window);
