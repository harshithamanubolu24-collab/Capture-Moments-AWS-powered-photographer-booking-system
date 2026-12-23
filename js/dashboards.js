/* ==========================================================================
   Capturing Moments — Customer, Photographer & Admin Dashboards
   ========================================================================== */

(function (global) {
  'use strict';

  const A = () => global.CM_App;

  function renderDashboard() {
    const user = A().getCurrentUser();
    if (!user) return '';
    if (user.role === 'admin') return renderAdminDashboard(user);
    if (user.role === 'photographer') return renderPhotographerDashboard(user);
    return renderCustomerDashboard(user);
  }

  function bindDashboardEvents() {
    const user = A().getCurrentUser();
    if (!user) return;

    document.querySelectorAll('[data-dash-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        A().state.dashTab = btn.dataset.dashTab;
        A().renderMain();
      });
    });

    document.getElementById('btnDashLogout')?.addEventListener('click', () => A().handleLogout());

    if (user.role === 'admin') bindAdminEvents(user);
    else if (user.role === 'photographer') bindPhotographerEvents(user);
    else bindCustomerEvents(user);
  }

  /* ------------------------------------------------------------------------
     Shared Booking Stepper & Invoice Modal
     ------------------------------------------------------------------------ */
  function renderBookingStepper(status) {
    if (status === 'cancelled' || status === 'rejected') {
      return `<div class="badge badge-danger" style="align-self:flex-start">${status === 'cancelled' ? 'Booking Cancelled' : 'Declined by Photographer'}</div>`;
    }
    const steps = [
      { key: 'pending', label: 'Requested' },
      { key: 'confirmed', label: 'Confirmed' },
      { key: 'completed', label: 'Completed' }
    ];
    const rank = { pending: 0, confirmed: 1, completed: 2 }[status] ?? 0;
    return `
      <div class="stepper">
        ${steps.map((s, i) => `
          <div class="step-dot-item ${i < rank || (i === 2 && status === 'completed') ? 'done' : i === rank ? 'current' : ''}">
            <span class="step-circle">${i < rank || (i === 2 && status === 'completed') ? '✓' : i + 1}</span>
            <span>${s.label}</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  function openBookingInvoice(bookingId) {
    const { esc, formatINR, formatDate, statusBadge, openModal } = A();
    const b = CM_DB.state.bookings.find(x => x.id === bookingId);
    if (!b) return;
    openModal(`
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:20px;padding-right:32px">
        <div>
          <p class="section-eyebrow">Booking Summary &amp; Receipt</p>
          <h2 class="modal-title" style="padding:0;margin:0">${esc(b.id)}</h2>
        </div>
        ${statusBadge(b.status)}
      </div>

      <div class="price-summary-box" style="margin-bottom:18px">
        <div class="summary-row"><span>Customer</span><strong>${esc(b.customerName)} (${esc(b.customerEmail)})</strong></div>
        <div class="summary-row"><span>Phone</span><span>${esc(b.customerPhone || '—')}</span></div>
        <div class="summary-row"><span>Photographer</span><strong>${esc(b.photographerName)}</strong></div>
        <div class="summary-row"><span>Package</span><strong>${esc(b.packageName)} · ${esc(b.category)}</strong></div>
        ${b.purpose ? `<div class="summary-row"><span>Purpose / Occasion</span><strong>${esc(b.purpose)}</strong></div>` : ''}
        ${b.attireStyle ? `<div class="summary-row"><span>Attire / Styling</span><strong>${esc(b.attireStyle)}</strong></div>` : ''}
        <div class="summary-row"><span>Event Date</span><strong>${esc(formatDate(b.eventDate))}</strong></div>
        <div class="summary-row"><span>Time Slot</span><span>${esc(b.timeSlot)}</span></div>
        <div class="summary-row"><span>Venue</span><span>${esc(b.location)}</span></div>
        <div class="summary-row"><span>Guests / Subjects</span><span>${esc(b.guests)}</span></div>
        <div class="summary-row"><span>Session Fee</span><span>${formatINR(b.price)}</span></div>
        <div class="summary-row"><span>Platform &amp; Cloud Gallery Fee</span><span>${formatINR(b.platformFee)}</span></div>
        <div class="summary-row total"><span>Total Amount</span><span>${formatINR(b.totalAmount)}</span></div>
      </div>

      ${b.notes ? `<p class="form-help" style="margin-bottom:10px"><strong>Customer Notes:</strong> ${esc(b.notes)}</p>` : ''}
      ${b.photographerNote ? `<p class="form-help" style="margin-bottom:18px"><strong>Studio Update:</strong> ${esc(b.photographerNote)}</p>` : ''}

      <div class="actions-row" style="justify-content:flex-end">
        <button class="btn btn-outline btn-sm" onclick="window.print()">Print Receipt</button>
      </div>
    `);
  }

  /* ========================================================================
     1. CUSTOMER DASHBOARD
     ======================================================================== */
  function renderCustomerDashboard(user) {
    const { esc, formatINR, formatDate, avatarHtml, statusBadge, renderPhotographerCard } = A();
    const tab = A().state.dashTab || 'overview';
    const validTabs = ['overview', 'bookings', 'saved', 'profile'];
    const activeTab = validTabs.includes(tab) ? tab : 'overview';

    const myBookings = CM_DB.state.bookings.filter(b => b.customerId === user.id);
    const upcoming = myBookings.filter(b => b.status === 'confirmed' || b.status === 'pending');
    const completed = myBookings.filter(b => b.status === 'completed');
    const favIds = user.favorites || [];
    const savedPhotographers = CM_DB.state.photographers.filter(p => favIds.includes(p.id) && p.approvalStatus === 'approved');
    const bkFilter = A().state.bookingStatusFilter || 'all';
    const filteredBookings = bkFilter === 'all' ? myBookings : myBookings.filter(b => b.status === bkFilter);

    return `
      <div class="dashboard-shell">
        <div class="container dashboard-layout">
          <aside class="dash-sidebar">
            <div class="dash-profile">
              ${avatarHtml('', user.name)}
              <div>
                <div class="dash-profile-name">${esc(user.name)}</div>
                <div class="dash-profile-role">Customer Account</div>
              </div>
            </div>
            <nav class="dash-nav">
              <button class="dash-nav-btn ${activeTab === 'overview' ? 'active' : ''}" data-dash-tab="overview">
                <span class="dash-nav-left">Overview</span>
              </button>
              <button class="dash-nav-btn ${activeTab === 'bookings' ? 'active' : ''}" data-dash-tab="bookings">
                <span class="dash-nav-left">My Bookings</span>
                <span class="dash-count">${myBookings.length}</span>
              </button>
              <button class="dash-nav-btn ${activeTab === 'saved' ? 'active' : ''}" data-dash-tab="saved">
                <span class="dash-nav-left">Saved Studios</span>
                <span class="dash-count">${savedPhotographers.length}</span>
              </button>
              <button class="dash-nav-btn ${activeTab === 'profile' ? 'active' : ''}" data-dash-tab="profile">
                <span class="dash-nav-left">Profile Settings</span>
              </button>
            </nav>
            <div class="dash-sidebar-footer">
              <button class="btn btn-outline btn-sm btn-block" data-nav="explore" style="margin-bottom:8px">Browse Photographers</button>
              <button class="btn btn-ghost btn-sm btn-block" id="btnDashLogout">Sign Out</button>
            </div>
          </aside>

          <div class="dash-main">
            ${activeTab === 'overview' ? `
              <div class="dash-header">
                <div>
                  <h1>Hello, <em>${esc(user.name.split(' ')[0])}</em></h1>
                  <p>Track your upcoming photography sessions, invoices, and saved studios.</p>
                </div>
                <button class="btn btn-accent" data-nav="explore">+ Book New Session</button>
              </div>

              <div class="kpi-grid">
                <div class="kpi-card">
                  <span class="kpi-label">Total Bookings</span>
                  <strong class="kpi-value">${myBookings.length}</strong>
                  <span class="kpi-sub">All-time sessions</span>
                </div>
                <div class="kpi-card">
                  <span class="kpi-label">Upcoming</span>
                  <strong class="kpi-value">${upcoming.length}</strong>
                  <span class="kpi-sub">Pending &amp; confirmed</span>
                </div>
                <div class="kpi-card">
                  <span class="kpi-label">Completed</span>
                  <strong class="kpi-value">${completed.length}</strong>
                  <span class="kpi-sub">Ready for review</span>
                </div>
                <div class="kpi-card">
                  <span class="kpi-label">Saved Studios</span>
                  <strong class="kpi-value">${savedPhotographers.length}</strong>
                  <span class="kpi-sub">Shortlisted favorites</span>
                </div>
              </div>

              <div class="panel">
                <div class="panel-head">
                  <h3>Recent Bookings</h3>
                  <button class="btn btn-outline btn-sm" data-dash-tab="bookings">View All →</button>
                </div>
                ${myBookings.length ? `
                  <div style="display:flex;flex-direction:column;gap:14px">
                    ${myBookings.slice(0, 3).map(renderCustomerBookingCard).join('')}
                  </div>
                ` : `
                  <div class="empty-state">
                    <h3>No sessions booked yet</h3>
                    <p>Explore our verified photographers and book your first shoot in minutes.</p>
                    <button class="btn btn-primary" data-nav="explore">Discover Photographers</button>
                  </div>
                `}
              </div>
            ` : activeTab === 'bookings' ? `
              <div class="dash-header">
                <div>
                  <h1>My <em>bookings</em></h1>
                  <p>Monitor status updates, cancel upcoming requests, or leave verified ratings &amp; reviews.</p>
                </div>
                <button class="btn btn-accent" data-nav="explore">+ Book Session</button>
              </div>

              <div class="category-strip" style="margin-bottom:0">
                ${['all', 'pending', 'confirmed', 'completed', 'cancelled', 'rejected'].map(st => `
                  <button class="chip ${bkFilter === st ? 'active' : ''}" data-bk-filter="${st}">${st === 'all' ? 'All Bookings' : st.charAt(0).toUpperCase() + st.slice(1)}</button>
                `).join('')}
              </div>

              ${filteredBookings.length ? `
                <div style="display:flex;flex-direction:column;gap:16px">
                  ${filteredBookings.map(renderCustomerBookingCard).join('')}
                </div>
              ` : `
                <div class="empty-state">
                  <h3>No bookings in this status</h3>
                  <p>Switch status filters above or explore photographers to schedule a new shoot.</p>
                </div>
              `}
            ` : activeTab === 'saved' ? `
              <div class="dash-header">
                <div>
                  <h1>Saved <em>studios</em></h1>
                  <p>Your shortlisted photographers ready to compare and book.</p>
                </div>
              </div>
              ${savedPhotographers.length ? `
                <div class="photographers-grid" style="grid-template-columns:repeat(2,minmax(0,1fr))">
                  ${savedPhotographers.map(renderPhotographerCard).join('')}
                </div>
              ` : `
                <div class="empty-state">
                  <h3>No saved photographers yet</h3>
                  <p>Tap the heart icon on any photographer card to save them for later comparison.</p>
                  <button class="btn btn-primary" data-nav="explore">Browse Photographers</button>
                </div>
              `}
            ` : `
              <div class="dash-header">
                <div>
                  <h1>Profile <em>settings</em></h1>
                  <p>Keep your contact details updated so photographers can coordinate effortlessly.</p>
                </div>
              </div>
              <div class="panel">
                <form id="custProfileForm" class="form-grid">
                  <div class="field">
                    <label for="cpName">Full Name</label>
                    <input class="input" id="cpName" value="${esc(user.name)}" required />
                  </div>
                  <div class="field">
                    <label for="cpPhone">Phone Number</label>
                    <input class="input" id="cpPhone" value="${esc(user.phone || '')}" required />
                  </div>
                  <div class="field">
                    <label for="cpEmail">Email (Cognito ID)</label>
                    <input class="input" id="cpEmail" value="${esc(user.email)}" disabled />
                  </div>
                  <div class="field">
                    <label for="cpCity">Preferred City</label>
                    <select class="select" id="cpCity">
                      ${CM_DB.LOCATIONS.map(l => `<option value="${esc(l)}" ${user.location === l ? 'selected' : ''}>${esc(l)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="full">
                    <button type="submit" class="btn btn-primary">Save Profile Changes</button>
                  </div>
                </form>
              </div>
            `}
          </div>
        </div>
      </div>
    `;
  }

  function renderCustomerBookingCard(b) {
    const { esc, formatINR, formatDate, statusBadge } = A();
    const canCancel = b.status === 'pending' || b.status === 'confirmed';
    const canReview = b.status === 'completed' && !b.reviewed;
    return `
      <article class="booking-card">
        <div class="booking-card-top">
          <div>
            <span class="booking-id">${esc(b.id)} · Requested ${esc(formatDate(b.createdAt))}</span>
            <h3 style="font-size:1.55rem;margin-top:2px">${esc(b.photographerName)} — <em>${esc(b.packageName)}</em></h3>
          </div>
          ${statusBadge(b.status)}
        </div>

        ${renderBookingStepper(b.status)}

        <div class="booking-details-grid">
          <div class="booking-detail-item"><span>Event Date</span><strong>${esc(formatDate(b.eventDate))}</strong></div>
          <div class="booking-detail-item"><span>Purpose</span><strong>${esc(b.purpose || b.category)}</strong></div>
          <div class="booking-detail-item"><span>Attire Style</span><strong>${esc(b.attireStyle || 'Editorial Classic')}</strong></div>
          <div class="booking-detail-item"><span>Total</span><strong>${formatINR(b.totalAmount)}</strong></div>
        </div>

        ${b.photographerNote ? `<p class="form-help"><strong>Studio Message:</strong> ${esc(b.photographerNote)}</p>` : ''}

        <div class="actions-row" style="justify-content:flex-end">
          <button class="btn btn-outline btn-sm" data-view-invoice="${esc(b.id)}">View Summary</button>
          <button class="btn btn-ghost btn-sm" data-view-photographer="${esc(b.photographerId)}">View Studio</button>
          ${canCancel ? `<button class="btn btn-danger btn-sm" data-cancel-booking="${esc(b.id)}">Cancel Booking</button>` : ''}
          ${canReview ? `<button class="btn btn-accent btn-sm" data-review-booking="${esc(b.id)}">★ Write Review</button>` : ''}
          ${b.reviewed ? `<span class="badge badge-ok">Reviewed</span>` : ''}
        </div>
      </article>
    `;
  }

  function bindCustomerEvents(user) {
    document.querySelectorAll('[data-bk-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        A().state.bookingStatusFilter = btn.dataset.bkFilter;
        A().renderMain();
      });
    });

    document.querySelectorAll('[data-view-invoice]').forEach(btn => {
      btn.addEventListener('click', () => openBookingInvoice(btn.dataset.viewInvoice));
    });

    document.querySelectorAll('[data-view-photographer]').forEach(btn => {
      btn.addEventListener('click', () => A().openPhotographerProfile(btn.dataset.viewPhotographer));
    });

    document.querySelectorAll('[data-book-photographer]').forEach(btn => {
      btn.addEventListener('click', () => A().openBookingModal(btn.dataset.bookPhotographer));
    });

    document.querySelectorAll('[data-toggle-fav]').forEach(btn => {
      btn.addEventListener('click', () => A().toggleFavorite(btn.dataset.toggleFav));
    });

    document.querySelectorAll('[data-review-booking]').forEach(btn => {
      btn.addEventListener('click', () => A().openReviewModal(btn.dataset.reviewBooking));
    });

    document.querySelectorAll('[data-cancel-booking]').forEach(btn => {
      btn.addEventListener('click', () => {
        const b = CM_DB.state.bookings.find(x => x.id === btn.dataset.cancelBooking);
        if (!b) return;
        A().openModal(`
          <h2 class="modal-title">Cancel booking <em>${A().esc(b.id)}</em>?</h2>
          <p class="modal-subtitle">${A().esc(b.photographerName)} · ${A().esc(A().formatDate(b.eventDate))}</p>
          <form id="cancelBkForm" class="form-grid">
            <div class="field full">
              <label for="cancelReason">Reason for cancellation (optional)</label>
              <textarea class="textarea" id="cancelReason" placeholder="Schedule change, venue shift, etc."></textarea>
            </div>
            <div class="full actions-row" style="justify-content:flex-end">
              <button type="button" class="btn btn-outline" id="btnAbortCancel">Keep Booking</button>
              <button type="submit" class="btn btn-danger">Confirm Cancellation</button>
            </div>
          </form>
        `);
        document.getElementById('btnAbortCancel')?.addEventListener('click', () => A().closeModal());
        document.getElementById('cancelBkForm')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const reason = document.getElementById('cancelReason').value.trim();
          b.status = 'cancelled';
          b.photographerNote = reason ? `Cancelled by customer: ${reason}` : 'Cancelled by customer.';
          CM_DB.save();
          AWSService.dbEvent('UpdateItem', 'CM_Bookings', `${b.id} -> status=cancelled`);
          AWSService.notify('SES', b.customerEmail, `Booking Cancelled: ${b.id}`);
          A().closeModal();
          A().toast(`Booking ${b.id} cancelled.`, 'info');
          A().renderMain();
        });
      });
    });

    document.getElementById('custProfileForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      user.name = document.getElementById('cpName').value.trim();
      user.phone = document.getElementById('cpPhone').value.trim();
      user.location = document.getElementById('cpCity').value;
      CM_DB.save();
      AWSService.dbEvent('UpdateItem', 'CM_Users', `${user.id} profile updated`);
      A().renderHeader();
      A().toast('Profile updated successfully.', 'ok');
    });
  }

  /* ========================================================================
     2. PHOTOGRAPHER STUDIO DASHBOARD
     ======================================================================== */
  function renderPhotographerDashboard(user) {
    const { esc, formatINR, formatDate, avatarHtml, statusBadge, starsHtml } = A();
    const p = CM_DB.state.photographers.find(x => x.id === user.photographerId);
    if (!p) {
      return `<div class="container section"><div class="empty-state"><h3>Studio profile not found</h3></div></div>`;
    }

    const tab = A().state.dashTab || 'overview';
    const validTabs = ['overview', 'requests', 'availability', 'portfolio', 'profile', 'customers', 'reviews'];
    const activeTab = validTabs.includes(tab) ? tab : 'overview';

    const myBookings = CM_DB.state.bookings.filter(b => b.photographerId === p.id);
    const pendingReqs = myBookings.filter(b => b.status === 'pending');
    const upcoming = myBookings.filter(b => b.status === 'confirmed');
    const revenue = myBookings.filter(b => b.status === 'confirmed' || b.status === 'completed').reduce((acc, b) => acc + Number(b.price), 0);
    const stats = CM_DB.getRatingStats(p.id);
    const myPortfolio = CM_DB.state.portfolio.filter(it => it.photographerId === p.id);
    const myReviews = CM_DB.state.reviews.filter(r => r.photographerId === p.id);

    // Aggregate customers who booked this photographer
    const customerMap = new Map();
    myBookings.forEach(b => {
      const existing = customerMap.get(b.customerId) || {
        id: b.customerId,
        name: b.customerName,
        email: b.customerEmail,
        phone: b.customerPhone,
        count: 0,
        spend: 0,
        lastDate: b.eventDate
      };
      existing.count++;
      if (b.status === 'confirmed' || b.status === 'completed') existing.spend += Number(b.price);
      if (b.eventDate > existing.lastDate) existing.lastDate = b.eventDate;
      customerMap.set(b.customerId, existing);
    });
    const customers = Array.from(customerMap.values());

    return `
      <div class="dashboard-shell">
        <div class="container dashboard-layout">
          <aside class="dash-sidebar">
            <div class="dash-profile">
              ${avatarHtml(p.avatar, p.name)}
              <div>
                <div class="dash-profile-name">${esc(p.name)}</div>
                <div class="dash-profile-role">${esc(p.studioName)}</div>
              </div>
            </div>
            <nav class="dash-nav">
              <button class="dash-nav-btn ${activeTab === 'overview' ? 'active' : ''}" data-dash-tab="overview">Overview</button>
              <button class="dash-nav-btn ${activeTab === 'requests' ? 'active' : ''}" data-dash-tab="requests">
                <span class="dash-nav-left">Bookings</span>
                ${pendingReqs.length ? `<span class="dash-count">${pendingReqs.length}</span>` : ''}
              </button>
              <button class="dash-nav-btn ${activeTab === 'availability' ? 'active' : ''}" data-dash-tab="availability">Availability</button>
              <button class="dash-nav-btn ${activeTab === 'portfolio' ? 'active' : ''}" data-dash-tab="portfolio">
                <span class="dash-nav-left">Portfolio</span>
                <span class="dash-count">${myPortfolio.length}</span>
              </button>
              <button class="dash-nav-btn ${activeTab === 'profile' ? 'active' : ''}" data-dash-tab="profile">Profile &amp; Pricing</button>
              <button class="dash-nav-btn ${activeTab === 'customers' ? 'active' : ''}" data-dash-tab="customers">Customers</button>
              <button class="dash-nav-btn ${activeTab === 'reviews' ? 'active' : ''}" data-dash-tab="reviews">Reviews</button>
            </nav>
            <div class="dash-sidebar-footer">
              <button class="btn btn-outline btn-sm btn-block" id="btnPreviewPublicProfile" style="margin-bottom:8px">Preview Public Profile</button>
              <button class="btn btn-ghost btn-sm btn-block" id="btnDashLogout">Sign Out</button>
            </div>
          </aside>

          <div class="dash-main">
            ${p.approvalStatus === 'pending' ? `
              <div class="panel" style="background:var(--warn-bg);border-color:var(--warn-border);padding:16px 20px">
                <strong style="color:var(--warn-ink)">⏳ Pending Admin Approval:</strong>
                <span style="font-size:0.88rem;color:var(--warn-ink)"> Your studio is hidden from public search until an Admin approves your registration. Feel free to polish your profile and upload portfolio shots now!</span>
              </div>
            ` : p.approvalStatus === 'rejected' ? `
              <div class="panel" style="background:var(--danger-bg);border-color:var(--danger-border);padding:16px 20px">
                <strong style="color:var(--danger-ink)">Registration Not Approved:</strong>
                <span style="font-size:0.88rem;color:var(--danger-ink)"> ${esc(p.adminFeedback || 'Please update your studio details and contact Admin.')}</span>
              </div>
            ` : ''}

            ${activeTab === 'overview' ? `
              <div class="dash-header">
                <div>
                  <h1>Studio <em>overview</em></h1>
                  <p>Manage incoming requests, upcoming shoots, portfolio uploads, and availability.</p>
                </div>
                <button class="btn btn-accent" data-dash-tab="portfolio">+ Upload Portfolio</button>
              </div>

              <div class="kpi-grid">
                <div class="kpi-card">
                  <span class="kpi-label">Pending Requests</span>
                  <strong class="kpi-value">${pendingReqs.length}</strong>
                  <span class="kpi-sub">Awaiting response</span>
                </div>
                <div class="kpi-card">
                  <span class="kpi-label">Upcoming Confirmed</span>
                  <strong class="kpi-value">${upcoming.length}</strong>
                  <span class="kpi-sub">Scheduled sessions</span>
                </div>
                <div class="kpi-card">
                  <span class="kpi-label">Projected Revenue</span>
                  <strong class="kpi-value">${formatINR(revenue)}</strong>
                  <span class="kpi-sub">Confirmed + completed</span>
                </div>
                <div class="kpi-card">
                  <span class="kpi-label">Client Rating</span>
                  <strong class="kpi-value">★ ${stats.avg}</strong>
                  <span class="kpi-sub">${stats.count} verified review${stats.count === 1 ? '' : 's'}</span>
                </div>
              </div>

              <div class="panel">
                <div class="panel-head">
                  <h3>Pending Booking Requests</h3>
                  <button class="btn btn-outline btn-sm" data-dash-tab="requests">Manage All Bookings →</button>
                </div>
                ${pendingReqs.length ? renderPhotographerBookingTable(pendingReqs) : '<p class="form-help">All caught up! No pending requests right now.</p>'}
              </div>
            ` : activeTab === 'requests' ? `
              <div class="dash-header">
                <div>
                  <h1>Bookings &amp; <em>requests</em></h1>
                  <p>Accept or reject incoming inquiries, and mark completed sessions to unlock client reviews.</p>
                </div>
              </div>
              <div class="panel">
                ${myBookings.length ? renderPhotographerBookingTable(myBookings) : '<p class="form-help">No booking requests yet.</p>'}
              </div>
            ` : activeTab === 'availability' ? `
              <div class="dash-header">
                <div>
                  <h1>Manage <em>availability</em></h1>
                  <p>Click any open date to mark it <strong>Blocked</strong> or click a blocked date to re-open it. Confirmed/pending bookings are locked automatically.</p>
                </div>
              </div>
              <div class="panel">
                <div id="photoCalEditMount"></div>
                <div style="margin-top:16px">
                  <strong style="font-size:0.84rem">Currently Blocked Dates (${(p.blockedDates || []).length}):</strong>
                  <div class="tag-row" style="margin-top:8px">
                    ${(p.blockedDates || []).length ? p.blockedDates.sort().map(d => `<span class="badge badge-danger">${esc(formatDate(d))}</span>`).join('') : '<span class="form-help">All future dates are currently open for booking.</span>'}
                  </div>
                </div>
              </div>
            ` : activeTab === 'portfolio' ? `
              <div class="dash-header">
                <div>
                  <h1>Portfolio <em>gallery</em></h1>
                  <p>Upload real photography samples via simulated <strong>AWS S3 Presigned PUT</strong> storage.</p>
                </div>
              </div>

              <div class="panel">
                <h3 style="margin-bottom:14px">Upload New Photograph</h3>
                <form id="portfolioUploadForm" class="form-grid">
                  <div class="field full">
                    <div class="dropzone" id="pfDropzone">
                      <input type="file" id="pfFileInput" accept="image/*" hidden />
                      <p style="font-weight:600">Drop an image here or click to browse</p>
                      <p class="form-help">JPG, PNG, or WebP · Automatically compressed for fast local storage</p>
                      <img id="pfPreviewImg" class="upload-preview hidden" alt="Upload preview" />
                    </div>
                  </div>
                  <div class="field">
                    <label for="pfTitle">Photo Title</label>
                    <input class="input" id="pfTitle" required placeholder="e.g., Sunset Courtyard Vows" />
                  </div>
                  <div class="field">
                    <label for="pfCat">Category</label>
                    <select class="select" id="pfCat">
                      ${CM_DB.CATEGORIES.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="field">
                    <label for="pfLoc">Shoot Location</label>
                    <input class="input" id="pfLoc" value="${esc(p.location)}" required />
                  </div>
                  <div class="field">
                    <label for="pfCap">Short Caption</label>
                    <input class="input" id="pfCap" placeholder="Lighting, lens, or mood note..." />
                  </div>
                  <div class="full">
                    <button type="submit" class="btn btn-accent">Upload to S3 Gallery</button>
                  </div>
                </form>
              </div>

              <div class="panel">
                <div class="panel-head">
                  <h3>Your Published Images (${myPortfolio.length})</h3>
                </div>
                ${myPortfolio.length ? `
                  <div class="manage-gallery-grid">
                    ${myPortfolio.map(it => `
                      <div class="manage-photo-card">
                        <img src="${esc(it.imageUrl)}" alt="${esc(it.title)}" />
                        <div class="manage-photo-info">
                          <span class="badge badge-accent" style="align-self:flex-start">${esc(it.category)}</span>
                          <strong style="font-size:0.9rem">${esc(it.title)}</strong>
                          <span class="form-help">${esc(it.location)}</span>
                          <div class="actions-row" style="margin-top:6px">
                            <button class="btn btn-outline btn-sm" data-set-cover="${esc(it.imageUrl)}">Set Cover</button>
                            <button class="btn btn-danger btn-sm" data-del-pf="${esc(it.id)}">Delete</button>
                          </div>
                        </div>
                      </div>
                    `).join('')}
                  </div>
                ` : '<p class="form-help">No portfolio images yet. Upload your first masterpiece above!</p>'}
              </div>
            ` : activeTab === 'profile' ? `
              <div class="dash-header">
                <div>
                  <h1>Profile, categories &amp; <em>pricing</em></h1>
                  <p>Update your studio details, specialties, gear list, and transparent package pricing.</p>
                </div>
              </div>

              <div class="panel">
                <h3 style="margin-bottom:14px">Studio Details</h3>
                <form id="photoProfileForm" class="form-grid">
                  <div class="field">
                    <label for="ppName">Lead Photographer Name</label>
                    <input class="input" id="ppName" value="${esc(p.name)}" required />
                  </div>
                  <div class="field">
                    <label for="ppStudio">Studio Name</label>
                    <input class="input" id="ppStudio" value="${esc(p.studioName)}" required />
                  </div>
                  <div class="field">
                    <label for="ppLoc">Primary City</label>
                    <select class="select" id="ppLoc">
                      ${CM_DB.LOCATIONS.map(l => `<option value="${esc(l)}" ${p.location === l ? 'selected' : ''}>${esc(l)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="field">
                    <label for="ppExp">Years Experience</label>
                    <input class="input" type="number" id="ppExp" min="0" value="${p.experienceYears}" required />
                  </div>
                  <div class="field">
                    <label for="ppStart">Starting Price (₹)</label>
                    <input class="input" type="number" id="ppStart" min="1000" value="${p.startingPrice}" required />
                  </div>
                  <div class="field">
                    <label for="ppResp">Avg Response Time</label>
                    <input class="input" id="ppResp" value="${esc(p.responseTime || '< 2 hrs')}" />
                  </div>
                  <div class="field full">
                    <label for="ppGear">Camera Gear</label>
                    <input class="input" id="ppGear" value="${esc(p.gear || '')}" />
                  </div>
                  <div class="field full">
                    <label>Photography Categories</label>
                    <div style="display:flex;flex-wrap:wrap;gap:12px;padding-top:4px">
                      ${CM_DB.CATEGORIES.map(c => `
                        <label style="display:inline-flex;align-items:center;gap:6px;text-transform:none;font-weight:500;cursor:pointer">
                          <input type="checkbox" name="ppCat" value="${esc(c)}" ${(p.categories || []).includes(c) ? 'checked' : ''} /> ${esc(c)}
                        </label>
                      `).join('')}
                    </div>
                  </div>
                  <div class="field full">
                    <label for="ppBio">Studio Bio</label>
                    <textarea class="textarea" id="ppBio" required>${esc(p.bio)}</textarea>
                  </div>
                  <div class="full">
                    <button type="submit" class="btn btn-primary">Save Studio Profile</button>
                  </div>
                </form>
              </div>

              <div class="panel">
                <div class="panel-head">
                  <h3>Pricing Packages (${(p.packages || []).length})</h3>
                  <button class="btn btn-accent btn-sm" id="btnAddPackage">+ Add Package</button>
                </div>
                <div class="packages-grid">
                  ${(p.packages || []).map(pkg => `
                    <div class="package-card ${pkg.featured ? 'featured' : ''}">
                      <span class="badge badge-muted">${esc(pkg.category)}</span>
                      <h4 style="font-size:1.3rem">${esc(pkg.name)}</h4>
                      <div class="package-price">${formatINR(pkg.price)}</div>
                      <p class="form-help">${esc(pkg.duration)} · ${esc(pkg.deliverables)}</p>
                      <button class="btn btn-danger btn-sm" data-del-pkg="${esc(pkg.id)}" style="margin-top:auto">Remove Package</button>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : activeTab === 'customers' ? `
              <div class="dash-header">
                <div>
                  <h1>Customer <em>directory</em></h1>
                  <p>View client contacts, booking history, total spend, and save private studio notes.</p>
                </div>
              </div>
              <div class="panel">
                ${customers.length ? `
                  <div class="table-wrap">
                    <table class="data-table">
                      <thead>
                        <tr><th>Customer</th><th>Contact</th><th>Bookings</th><th>Total Spend</th><th>Last Event</th><th>Studio Note</th></tr>
                      </thead>
                      <tbody>
                        ${customers.map(c => `
                          <tr>
                            <td><div class="cell-title">${esc(c.name)}</div></td>
                            <td><div class="cell-sub">${esc(c.email)}</div><div class="cell-sub">${esc(c.phone)}</div></td>
                            <td>${c.count}</td>
                            <td><strong>${formatINR(c.spend)}</strong></td>
                            <td>${esc(formatDate(c.lastDate))}</td>
                            <td>
                              <div class="actions-row">
                                <input class="input" style="padding:6px 10px;font-size:0.8rem;min-width:170px" value="${esc((CM_DB.state.customerNotes || {})[c.id] || '')}" placeholder="Add private note..." data-note-input="${esc(c.id)}" />
                                <button class="btn btn-outline btn-sm" data-save-note="${esc(c.id)}">Save</button>
                              </div>
                            </td>
                          </tr>
                        `).join('')}
                      </tbody>
                    </table>
                  </div>
                ` : '<p class="form-help">No customers have booked your studio yet.</p>'}
              </div>
            ` : `
              <div class="dash-header">
                <div>
                  <h1>Client <em>reviews</em></h1>
                  <p>Average rating: <strong>★ ${stats.avg}</strong> across ${stats.count} verified review${stats.count === 1 ? '' : 's'}.</p>
                </div>
              </div>
              <div class="reviews-grid" style="grid-template-columns:repeat(2,minmax(0,1fr))">
                ${myReviews.length ? myReviews.map(r => `
                  <div class="review-card">
                    <div class="stars">${starsHtml(r.rating)}</div>
                    <h4>${esc(r.title)}</h4>
                    <p>“${esc(r.comment)}”</p>
                    <div class="review-author"><strong>${esc(r.customerName)}</strong><span>${esc(formatDate(r.createdAt))}</span></div>
                  </div>
                `).join('') : '<p class="form-help">No reviews received yet.</p>'}
              </div>
            `}
          </div>
        </div>
      </div>
    `;
  }

  function renderPhotographerBookingTable(bookings) {
    const { esc, formatINR, formatDate, statusBadge } = A();
    return `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr><th>Booking</th><th>Customer</th><th>Event Date</th><th>Package</th><th>Amount</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            ${bookings.map(b => `
              <tr>
                <td>
                  <div class="cell-title">${esc(b.id)}</div>
                  <div class="cell-sub">${esc(b.location)}</div>
                </td>
                <td>
                  <div class="cell-title">${esc(b.customerName)}</div>
                  <div class="cell-sub">${esc(b.customerEmail)}</div>
                </td>
                <td>${esc(formatDate(b.eventDate))}</td>
                <td>
                  <div class="cell-title">${esc(b.packageName)}</div>
                  <div class="cell-sub">${esc(b.category)}</div>
                </td>
                <td><strong>${formatINR(b.price)}</strong></td>
                <td>${statusBadge(b.status)}</td>
                <td>
                  <div class="actions-row">
                    <button class="btn btn-outline btn-sm" data-p-invoice="${esc(b.id)}">Details</button>
                    ${b.status === 'pending' ? `
                      <button class="btn btn-success btn-sm" data-p-action="confirm" data-bk-id="${esc(b.id)}">Accept</button>
                      <button class="btn btn-danger btn-sm" data-p-action="reject" data-bk-id="${esc(b.id)}">Reject</button>
                    ` : b.status === 'confirmed' ? `
                      <button class="btn btn-soft btn-sm" data-p-action="complete" data-bk-id="${esc(b.id)}">Mark Completed</button>
                    ` : ''}
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function bindPhotographerEvents(user) {
    const p = CM_DB.state.photographers.find(x => x.id === user.photographerId);
    if (!p) return;

    document.getElementById('btnPreviewPublicProfile')?.addEventListener('click', () => A().openPhotographerProfile(p.id));

    document.querySelectorAll('[data-p-invoice]').forEach(btn => {
      btn.addEventListener('click', () => openBookingInvoice(btn.dataset.pInvoice));
    });

    document.querySelectorAll('[data-p-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        const b = CM_DB.state.bookings.find(x => x.id === btn.dataset.bkId);
        if (!b) return;
        const action = btn.dataset.pAction;
        if (action === 'confirm') {
          b.status = 'confirmed';
          b.photographerNote = 'Confirmed by photographer! We look forward to your session.';
          AWSService.notify('SES', b.customerEmail, `Booking Confirmed: ${b.id}`);
          A().toast(`Accepted booking ${b.id}!`, 'ok');
        } else if (action === 'reject') {
          b.status = 'rejected';
          b.photographerNote = 'Photographer is unavailable for this slot.';
          AWSService.notify('SES', b.customerEmail, `Booking Update: ${b.id} could not be accepted`);
          A().toast(`Rejected booking ${b.id}.`, 'info');
        } else if (action === 'complete') {
          b.status = 'completed';
          b.photographerNote = 'Session completed! Gallery delivery initiated via S3/CloudFront.';
          AWSService.notify('SES', b.customerEmail, `Session Completed: ${b.id} — Leave a review!`);
          A().toast(`Marked ${b.id} completed. Customer can now leave a review.`, 'ok');
        }
        CM_DB.save();
        AWSService.dbEvent('UpdateItem', 'CM_Bookings', `${b.id} -> status=${b.status}`);
        A().renderHeader();
        A().renderMain();
      });
    });

    // Availability calendar editor
    if (document.getElementById('photoCalEditMount')) {
      const mountCal = () => {
        A().renderCalendarWidget('photoCalEditMount', p.id, {
          mode: 'edit',
          onSelect: (dateStr) => {
            if (CM_DB.isDateBooked(p.id, dateStr)) {
              A().toast('This date has an active booking and cannot be blocked.', 'warn');
              return;
            }
            if (!Array.isArray(p.blockedDates)) p.blockedDates = [];
            const idx = p.blockedDates.indexOf(dateStr);
            if (idx >= 0) {
              p.blockedDates.splice(idx, 1);
              A().toast(`Opened ${A().formatDate(dateStr)} for booking.`, 'ok');
            } else {
              p.blockedDates.push(dateStr);
              A().toast(`Blocked ${A().formatDate(dateStr)}.`, 'info');
            }
            CM_DB.save();
            AWSService.dbEvent('UpdateItem', 'CM_Photographers', `blockedDates updated for ${p.id}`);
            A().renderMain();
          }
        });
      };
      mountCal();
    }

    // Portfolio Upload
    const dropzone = document.getElementById('pfDropzone');
    const fileInput = document.getElementById('pfFileInput');
    const preview = document.getElementById('pfPreviewImg');
    let selectedFile = null;

    if (dropzone && fileInput) {
      dropzone.addEventListener('click', () => fileInput.click());
      dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
      dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
      });
      fileInput.addEventListener('change', () => {
        if (fileInput.files[0]) handleFile(fileInput.files[0]);
      });
    }

    function handleFile(file) {
      if (!file.type.startsWith('image/')) {
        A().toast('Please choose a valid image file.', 'err');
        return;
      }
      selectedFile = file;
      const reader = new FileReader();
      reader.onload = (ev) => {
        preview.src = ev.target.result;
        preview.classList.remove('hidden');
      };
      reader.readAsDataURL(file);
    }

    document.getElementById('portfolioUploadForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!selectedFile) {
        A().toast('Please select an image to upload.', 'warn');
        return;
      }
      try {
        const { url, s3Key } = await AWSService.uploadPortfolioImage(selectedFile, p.id);
        const item = {
          id: 'pf-' + Date.now(),
          photographerId: p.id,
          title: document.getElementById('pfTitle').value.trim(),
          category: document.getElementById('pfCat').value,
          location: document.getElementById('pfLoc').value.trim(),
          caption: document.getElementById('pfCap').value.trim(),
          imageUrl: url,
          s3Key
        };
        CM_DB.state.portfolio.unshift(item);
        CM_DB.save();
        AWSService.dbEvent('PutItem', 'CM_Portfolio', item.id);
        A().toast('Photograph uploaded to S3 portfolio gallery!', 'ok');
        A().renderMain();
      } catch (err) {
        A().toast(err.message || 'Upload failed.', 'err');
      }
    });

    document.querySelectorAll('[data-set-cover]').forEach(btn => {
      btn.addEventListener('click', () => {
        p.coverImage = btn.dataset.setCover;
        CM_DB.save();
        A().toast('Cover photo updated!', 'ok');
      });
    });

    document.querySelectorAll('[data-del-pf]').forEach(btn => {
      btn.addEventListener('click', () => {
        CM_DB.state.portfolio = CM_DB.state.portfolio.filter(it => it.id !== btn.dataset.delPf);
        CM_DB.save();
        AWSService.dbEvent('DeleteItem', 'CM_Portfolio', btn.dataset.delPf);
        A().toast('Photograph removed.', 'info');
        A().renderMain();
      });
    });

    // Studio Profile & Packages
    document.getElementById('photoProfileForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const checkedCats = Array.from(document.querySelectorAll('input[name="ppCat"]:checked')).map(cb => cb.value);
      if (!checkedCats.length) {
        A().toast('Please select at least one photography category.', 'warn');
        return;
      }
      p.name = document.getElementById('ppName').value.trim();
      p.studioName = document.getElementById('ppStudio').value.trim();
      p.location = document.getElementById('ppLoc').value;
      p.experienceYears = Number(document.getElementById('ppExp').value) || 0;
      p.startingPrice = Number(document.getElementById('ppStart').value) || 15000;
      p.responseTime = document.getElementById('ppResp').value.trim();
      p.gear = document.getElementById('ppGear').value.trim();
      p.bio = document.getElementById('ppBio').value.trim();
      p.categories = checkedCats;
      user.name = p.name;
      CM_DB.save();
      AWSService.dbEvent('UpdateItem', 'CM_Photographers', p.id);
      A().renderHeader();
      A().toast('Studio profile saved!', 'ok');
    });

    document.getElementById('btnAddPackage')?.addEventListener('click', () => {
      A().openModal(`
        <h2 class="modal-title">Add pricing <em>package</em></h2>
        <p class="modal-subtitle">Create a clear offering clients can select while booking.</p>
        <form id="addPkgForm" class="form-grid">
          <div class="field">
            <label for="pkgName">Package Name</label>
            <input class="input" id="pkgName" required placeholder="e.g., Sunset Couple Story" />
          </div>
          <div class="field">
            <label for="pkgCat">Category</label>
            <select class="select" id="pkgCat">
              ${CM_DB.CATEGORIES.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="pkgPrice">Price (₹)</label>
            <input class="input" type="number" id="pkgPrice" min="1000" step="500" required value="30000" />
          </div>
          <div class="field">
            <label for="pkgDur">Duration</label>
            <input class="input" id="pkgDur" required placeholder="e.g., 4 Hours" />
          </div>
          <div class="field full">
            <label for="pkgDel">Deliverables</label>
            <input class="input" id="pkgDel" required placeholder="e.g., 180 edited high-res photographs" />
          </div>
          <div class="field full">
            <label for="pkgFeat">Key Inclusions (comma separated)</label>
            <input class="input" id="pkgFeat" placeholder="Lead photographer, Cloud gallery, Print license" />
          </div>
          <div class="full">
            <button type="submit" class="btn btn-accent btn-block">Add Package</button>
          </div>
        </form>
      `);
      document.getElementById('addPkgForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!Array.isArray(p.packages)) p.packages = [];
        p.packages.push({
          id: 'pkg-' + Date.now(),
          name: document.getElementById('pkgName').value.trim(),
          category: document.getElementById('pkgCat').value,
          price: Number(document.getElementById('pkgPrice').value) || 20000,
          duration: document.getElementById('pkgDur').value.trim(),
          deliverables: document.getElementById('pkgDel').value.trim(),
          features: document.getElementById('pkgFeat').value.split(',').map(s => s.trim()).filter(Boolean)
        });
        CM_DB.save();
        A().closeModal();
        A().toast('Package added to your studio!', 'ok');
        A().renderMain();
      });
    });

    document.querySelectorAll('[data-del-pkg]').forEach(btn => {
      btn.addEventListener('click', () => {
        if ((p.packages || []).length <= 1) {
          A().toast('Keep at least one active package on your studio profile.', 'warn');
          return;
        }
        p.packages = p.packages.filter(pk => pk.id !== btn.dataset.delPkg);
        CM_DB.save();
        A().toast('Package removed.', 'info');
        A().renderMain();
      });
    });

    // Customer internal notes
    document.querySelectorAll('[data-save-note]').forEach(btn => {
      btn.addEventListener('click', () => {
        const cid = btn.dataset.saveNote;
        const val = document.querySelector(`[data-note-input="${cid}"]`)?.value.trim() || '';
        if (!CM_DB.state.customerNotes) CM_DB.state.customerNotes = {};
        CM_DB.state.customerNotes[cid] = val;
        CM_DB.save();
        A().toast('Customer note saved.', 'ok');
      });
    });
  }

  /* ========================================================================
     3. ADMIN CONTROL CENTER
     ======================================================================== */
  function renderAdminDashboard(user) {
    const { esc, formatINR, formatDate, avatarHtml, statusBadge } = A();
    const tab = A().state.dashTab || 'overview';
    const validTabs = ['overview', 'approvals', 'photographers', 'customers', 'bookings'];
    const activeTab = validTabs.includes(tab) ? tab : 'overview';

    const customers = CM_DB.state.users.filter(u => u.role === 'customer');
    const photographers = CM_DB.state.photographers;
    const pendingPhotogs = photographers.filter(p => p.approvalStatus === 'pending');
    const approvedPhotogs = photographers.filter(p => p.approvalStatus === 'approved');
    const bookings = CM_DB.state.bookings;
    const gbv = bookings.filter(b => b.status === 'confirmed' || b.status === 'completed').reduce((s, b) => s + Number(b.totalAmount), 0);
    const reviews = CM_DB.state.reviews;
    const avgRating = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : '—';

    // Category chart counts
    const catCounts = CM_DB.CATEGORIES.map(c => ({
      category: c,
      count: bookings.filter(b => b.category === c).length
    }));
    const maxCatCount = Math.max(1, ...catCounts.map(x => x.count));

    // Status distribution
    const statusTotals = [
      { key: 'confirmed', label: 'Confirmed', color: '#2E7D4F', count: bookings.filter(b => b.status === 'confirmed').length },
      { key: 'completed', label: 'Completed', color: '#3968A3', count: bookings.filter(b => b.status === 'completed').length },
      { key: 'pending', label: 'Pending', color: '#D4922A', count: bookings.filter(b => b.status === 'pending').length },
      { key: 'cancelled', label: 'Cancelled / Rejected', color: '#BD4B3B', count: bookings.filter(b => b.status === 'cancelled' || b.status === 'rejected').length }
    ];
    const totalBkSafe = Math.max(1, bookings.length);

    // Filtered bookings table
    const abf = A().state.adminBookingFilter || 'all';
    const abq = (A().state.adminBookingQuery || '').toLowerCase();
    const filteredBookings = bookings.filter(b => {
      if (abf !== 'all' && b.status !== abf) return false;
      if (abq && !`${b.id} ${b.customerName} ${b.photographerName} ${b.category} ${b.location}`.toLowerCase().includes(abq)) return false;
      return true;
    });

    const auq = (A().state.adminUserQuery || '').toLowerCase();
    const filteredCustomers = customers.filter(u => !auq || `${u.name} ${u.email} ${u.location}`.toLowerCase().includes(auq));

    return `
      <div class="dashboard-shell">
        <div class="container dashboard-layout">
          <aside class="dash-sidebar">
            <div class="dash-profile">
              ${avatarHtml('', user.name)}
              <div>
                <div class="dash-profile-name">${esc(user.name)}</div>
                <div class="dash-profile-role">Platform Admin</div>
              </div>
            </div>
            <nav class="dash-nav">
              <button class="dash-nav-btn ${activeTab === 'overview' ? 'active' : ''}" data-dash-tab="overview">System Statistics</button>
              <button class="dash-nav-btn ${activeTab === 'approvals' ? 'active' : ''}" data-dash-tab="approvals">
                <span class="dash-nav-left">Approvals Queue</span>
                ${pendingPhotogs.length ? `<span class="dash-count">${pendingPhotogs.length}</span>` : ''}
              </button>
              <button class="dash-nav-btn ${activeTab === 'photographers' ? 'active' : ''}" data-dash-tab="photographers">
                <span class="dash-nav-left">Photographers</span>
                <span class="dash-count">${photographers.length}</span>
              </button>
              <button class="dash-nav-btn ${activeTab === 'customers' ? 'active' : ''}" data-dash-tab="customers">
                <span class="dash-nav-left">Customers</span>
                <span class="dash-count">${customers.length}</span>
              </button>
              <button class="dash-nav-btn ${activeTab === 'bookings' ? 'active' : ''}" data-dash-tab="bookings">
                <span class="dash-nav-left">All Bookings</span>
                <span class="dash-count">${bookings.length}</span>
              </button>
            </nav>
            <div class="dash-sidebar-footer">
              <button class="btn btn-outline btn-sm btn-block" data-nav="aws" style="margin-bottom:8px">AWS Cloud Logs</button>
              <button class="btn btn-soft btn-sm btn-block" id="btnResetDemoData" style="margin-bottom:8px">Reset Demo Data</button>
              <button class="btn btn-ghost btn-sm btn-block" id="btnDashLogout">Sign Out</button>
            </div>
          </aside>

          <div class="dash-main">
            ${activeTab === 'overview' ? `
              <div class="dash-header">
                <div>
                  <h1>System <em>statistics</em></h1>
                  <p>Real-time snapshot across users, studio approvals, bookings, and platform revenue.</p>
                </div>
                <button class="btn btn-outline" id="btnExportCsvOverview">Export Bookings CSV</button>
              </div>

              <div class="kpi-grid">
                <div class="kpi-card">
                  <span class="kpi-label">Gross Booking Value</span>
                  <strong class="kpi-value">${formatINR(gbv)}</strong>
                  <span class="kpi-sub">Confirmed + completed</span>
                </div>
                <div class="kpi-card">
                  <span class="kpi-label">Total Bookings</span>
                  <strong class="kpi-value">${bookings.length}</strong>
                  <span class="kpi-sub">${bookings.filter(b => b.status === 'pending').length} pending review</span>
                </div>
                <div class="kpi-card">
                  <span class="kpi-label">Photographers</span>
                  <strong class="kpi-value">${approvedPhotogs.length} <span style="font-size:1.1rem;color:var(--accent-hover)">/ ${photographers.length}</span></strong>
                  <span class="kpi-sub">${pendingPhotogs.length} awaiting approval</span>
                </div>
                <div class="kpi-card">
                  <span class="kpi-label">Platform Rating</span>
                  <strong class="kpi-value">★ ${avgRating}</strong>
                  <span class="kpi-sub">${customers.length} customers · ${reviews.length} reviews</span>
                </div>
              </div>

              <div class="charts-grid">
                <div class="panel">
                  <div class="panel-head"><h3>Bookings by Category</h3></div>
                  <div class="bar-chart">
                    ${catCounts.map(c => `
                      <div class="bar-row">
                        <span>${esc(c.category)}</span>
                        <div class="bar-track"><div class="bar-fill" style="width:${Math.round((c.count / maxCatCount) * 100)}%"></div></div>
                        <strong style="text-align:right">${c.count} book${c.count === 1 ? '' : 's'}</strong>
                      </div>
                    `).join('')}
                  </div>
                </div>

                <div class="panel">
                  <div class="panel-head"><h3>Booking Status Mix</h3></div>
                  <div class="status-bar-stacked">
                    ${statusTotals.map(s => `<div style="width:${(s.count / totalBkSafe) * 100}%;background:${s.color}" title="${s.label}: ${s.count}"></div>`).join('')}
                  </div>
                  <div class="status-breakdown">
                    ${statusTotals.map(s => `
                      <div class="status-legend-row">
                        <span style="display:inline-flex;align-items:center;gap:8px">
                          <span style="width:10px;height:10px;border-radius:3px;background:${s.color}"></span>
                          ${s.label}
                        </span>
                        <strong>${s.count} (${Math.round((s.count / totalBkSafe) * 100)}%)</strong>
                      </div>
                    `).join('')}
                  </div>
                </div>
              </div>

              <div class="panel">
                <div class="panel-head">
                  <h3>Recent AWS Cloud Activity</h3>
                  <button class="btn btn-outline btn-sm" data-nav="aws">Full AWS Console →</button>
                </div>
                <div class="aws-log-panel" style="max-height:210px">
                  ${AWSService.getLogs().slice(0, 7).map(l => `
                    <div class="aws-log-row">
                      <span class="aws-log-time">${esc(l.time)}</span>
                      <span class="aws-log-svc">${esc(l.service)}</span>
                      <span>${esc(l.message)}</span>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : activeTab === 'approvals' ? `
              <div class="dash-header">
                <div>
                  <h1>Photographer <em>approvals</em></h1>
                  <p>Review newly registered studios before they go live in public search.</p>
                </div>
              </div>

              ${pendingPhotogs.length ? `
                <div style="display:flex;flex-direction:column;gap:16px">
                  ${pendingPhotogs.map(p => `
                    <div class="booking-card">
                      <div class="booking-card-top">
                        <div style="display:flex;align-items:center;gap:14px">
                          ${avatarHtml(p.avatar, p.name)}
                          <div>
                            <h3 style="font-size:1.55rem">${esc(p.name)} — <em>${esc(p.studioName)}</em></h3>
                            <p class="form-help">${esc(p.email)} · ${esc(p.phone)} · ${esc(p.location)} · Starting ${formatINR(p.startingPrice)}</p>
                          </div>
                        </div>
                        ${statusBadge(p.approvalStatus)}
                      </div>
                      <p style="font-size:0.88rem;color:var(--ink-secondary)">${esc(p.bio)}</p>
                      <div class="tag-row" style="margin:0">${(p.categories || []).map(c => `<span class="tag">${esc(c)}</span>`).join('')}</div>
                      <div class="actions-row" style="justify-content:flex-end">
                        <button class="btn btn-outline btn-sm" data-adm-view-p="${esc(p.id)}">Inspect Profile</button>
                        <button class="btn btn-danger btn-sm" data-adm-reject="${esc(p.id)}">Reject</button>
                        <button class="btn btn-success btn-sm" data-adm-approve="${esc(p.id)}">Approve Studio</button>
                      </div>
                    </div>
                  `).join('')}
                </div>
              ` : `
                <div class="empty-state">
                  <h3>All applications reviewed</h3>
                  <p>There are currently no pending photographer registrations waiting for approval.</p>
                </div>
              `}
            ` : activeTab === 'photographers' ? `
              <div class="dash-header">
                <div>
                  <h1>Manage <em>photographers</em></h1>
                  <p>Approve, reject, inspect, or remove registered photography studios.</p>
                </div>
              </div>
              <div class="panel">
                <div class="table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr><th>Studio</th><th>City</th><th>Categories</th><th>Starting</th><th>Rating</th><th>Status</th><th>Actions</th></tr>
                    </thead>
                    <tbody>
                      ${photographers.map(p => {
                        const st = CM_DB.getRatingStats(p.id);
                        return `
                          <tr>
                            <td><div class="cell-title">${esc(p.name)}</div><div class="cell-sub">${esc(p.studioName)}</div></td>
                            <td>${esc(p.location)}</td>
                            <td><div class="cell-sub">${esc((p.categories || []).join(', '))}</div></td>
                            <td>${formatINR(p.startingPrice)}</td>
                            <td>★ ${st.avg} (${st.count})</td>
                            <td>${statusBadge(p.approvalStatus)}</td>
                            <td>
                              <div class="actions-row">
                                <button class="btn btn-outline btn-sm" data-adm-view-p="${esc(p.id)}">View</button>
                                ${p.approvalStatus !== 'approved' ? `<button class="btn btn-success btn-sm" data-adm-approve="${esc(p.id)}">Approve</button>` : ''}
                                ${p.approvalStatus === 'approved' ? `<button class="btn btn-danger btn-sm" data-adm-reject="${esc(p.id)}">Suspend</button>` : ''}
                                <button class="btn btn-ghost btn-sm" data-adm-del-p="${esc(p.id)}">Delete</button>
                              </div>
                            </td>
                          </tr>
                        `;
                      }).join('')}
                    </tbody>
                  </table>
                </div>
              </div>
            ` : activeTab === 'customers' ? `
              <div class="dash-header">
                <div>
                  <h1>Manage <em>customers</em></h1>
                  <p>View customer accounts, booking activity, and toggle active/suspended status.</p>
                </div>
                <input class="input" id="admUserSearch" style="max-width:260px" placeholder="Search customers..." value="${esc(A().state.adminUserQuery || '')}" />
              </div>
              <div class="panel">
                <div class="table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr><th>Customer</th><th>City</th><th>Joined</th><th>Bookings</th><th>Total Spend</th><th>Status</th><th>Actions</th></tr>
                    </thead>
                    <tbody>
                      ${filteredCustomers.map(c => {
                        const cBookings = bookings.filter(b => b.customerId === c.id);
                        const cSpend = cBookings.filter(b => b.status === 'confirmed' || b.status === 'completed').reduce((s, b) => s + Number(b.totalAmount), 0);
                        return `
                          <tr>
                            <td><div class="cell-title">${esc(c.name)}</div><div class="cell-sub">${esc(c.email)}</div></td>
                            <td>${esc(c.location || '—')}</td>
                            <td>${esc(formatDate(c.joinedAt))}</td>
                            <td>${cBookings.length}</td>
                            <td><strong>${formatINR(cSpend)}</strong></td>
                            <td>${statusBadge(c.status || 'active')}</td>
                            <td>
                              <div class="actions-row">
                                <button class="btn btn-outline btn-sm" data-adm-toggle-user="${esc(c.id)}">${c.status === 'suspended' ? 'Activate' : 'Suspend'}</button>
                                <button class="btn btn-danger btn-sm" data-adm-del-user="${esc(c.id)}">Delete</button>
                              </div>
                            </td>
                          </tr>
                        `;
                      }).join('')}
                    </tbody>
                  </table>
                </div>
              </div>
            ` : `
              <div class="dash-header">
                <div>
                  <h1>Monitor all <em>bookings</em></h1>
                  <p>Filter, inspect, override statuses, or export the full booking ledger as CSV.</p>
                </div>
                <button class="btn btn-accent btn-sm" id="btnExportCsv">Export CSV</button>
              </div>

              <div class="filter-panel" style="padding:14px 16px">
                <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center">
                  <input class="input" id="admBkSearch" style="max-width:300px" placeholder="Search ID, client, studio, city..." value="${esc(A().state.adminBookingQuery || '')}" />
                  <select class="select" id="admBkStatus" style="max-width:200px">
                    <option value="all" ${abf === 'all' ? 'selected' : ''}>All Statuses</option>
                    <option value="pending" ${abf === 'pending' ? 'selected' : ''}>Pending</option>
                    <option value="confirmed" ${abf === 'confirmed' ? 'selected' : ''}>Confirmed</option>
                    <option value="completed" ${abf === 'completed' ? 'selected' : ''}>Completed</option>
                    <option value="cancelled" ${abf === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                    <option value="rejected" ${abf === 'rejected' ? 'selected' : ''}>Rejected</option>
                  </select>
                </div>
              </div>

              <div class="panel">
                <div class="table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr><th>ID</th><th>Customer</th><th>Photographer</th><th>Date</th><th>Total</th><th>Status</th><th>Admin Override</th></tr>
                    </thead>
                    <tbody>
                      ${filteredBookings.map(b => `
                        <tr>
                          <td><div class="cell-title">${esc(b.id)}</div><div class="cell-sub">${esc(b.category)}</div></td>
                          <td>${esc(b.customerName)}</td>
                          <td>${esc(b.photographerName)}</td>
                          <td>${esc(formatDate(b.eventDate))}</td>
                          <td><strong>${formatINR(b.totalAmount)}</strong></td>
                          <td>${statusBadge(b.status)}</td>
                          <td>
                            <div class="actions-row">
                              <button class="btn btn-outline btn-sm" data-adm-inv="${esc(b.id)}">View</button>
                              <select class="select" style="padding:5px 8px;font-size:0.78rem;width:auto" data-adm-status="${esc(b.id)}">
                                ${['pending', 'confirmed', 'completed', 'cancelled', 'rejected'].map(st => `<option value="${st}" ${b.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                              </select>
                            </div>
                          </td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              </div>
            `}
          </div>
        </div>
      </div>
    `;
  }

  function exportBookingsCsv() {
    const rows = [
      ['Booking ID', 'Customer', 'Email', 'Photographer', 'Category', 'Purpose', 'Attire Style', 'Package', 'Event Date', 'Location', 'Status', 'Total Amount (INR)']
    ];
    CM_DB.state.bookings.forEach(b => {
      rows.push([b.id, b.customerName, b.customerEmail, b.photographerName, b.category, b.purpose || b.category, b.attireStyle || 'Editorial Classic', b.packageName, b.eventDate, b.location, b.status, b.totalAmount]);
    });
    const csv = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `capturing-moments-bookings-${CM_DB.offsetDate(0)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    AWSService.log('S3', 'Exported bookings report CSV');
    A().toast('Bookings CSV downloaded!', 'ok');
  }

  function bindAdminEvents() {
    document.getElementById('btnExportCsv')?.addEventListener('click', exportBookingsCsv);
    document.getElementById('btnExportCsvOverview')?.addEventListener('click', exportBookingsCsv);

    document.getElementById('btnResetDemoData')?.addEventListener('click', () => {
      CM_DB.resetDemo();
      A().toast('Demo data restored to defaults.', 'info');
      A().renderHeader();
      A().renderMain();
    });

    document.querySelectorAll('[data-adm-view-p]').forEach(btn => {
      btn.addEventListener('click', () => A().openPhotographerProfile(btn.dataset.admViewP));
    });

    document.querySelectorAll('[data-adm-approve]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = CM_DB.state.photographers.find(x => x.id === btn.dataset.admApprove);
        if (!p) return;
        p.approvalStatus = 'approved';
        p.adminFeedback = '';
        CM_DB.save();
        AWSService.dbEvent('UpdateItem', 'CM_Photographers', `${p.id} -> approvalStatus=approved`);
        AWSService.notify('SES', p.email, 'Congratulations! Your studio is approved on Capturing Moments');
        A().toast(`Approved ${p.name}! Now live in public search.`, 'ok');
        A().renderHeader();
        A().renderMain();
      });
    });

    document.querySelectorAll('[data-adm-reject]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = CM_DB.state.photographers.find(x => x.id === btn.dataset.admReject);
        if (!p) return;
        p.approvalStatus = 'rejected';
        p.adminFeedback = 'Paused or declined by Admin. Please reach out for review.';
        CM_DB.save();
        AWSService.dbEvent('UpdateItem', 'CM_Photographers', `${p.id} -> approvalStatus=rejected`);
        AWSService.notify('SES', p.email, 'Update regarding your Capturing Moments studio listing');
        A().toast(`Updated ${p.name} to rejected/suspended.`, 'info');
        A().renderHeader();
        A().renderMain();
      });
    });

    document.querySelectorAll('[data-adm-del-p]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.admDelP;
        CM_DB.state.photographers = CM_DB.state.photographers.filter(x => x.id !== pid);
        CM_DB.state.portfolio = CM_DB.state.portfolio.filter(x => x.photographerId !== pid);
        CM_DB.save();
        AWSService.dbEvent('DeleteItem', 'CM_Photographers', pid);
        A().toast('Photographer removed.', 'info');
        A().renderHeader();
        A().renderMain();
      });
    });

    document.querySelectorAll('[data-adm-toggle-user]').forEach(btn => {
      btn.addEventListener('click', () => {
        const u = CM_DB.state.users.find(x => x.id === btn.dataset.admToggleUser);
        if (!u) return;
        u.status = u.status === 'suspended' ? 'active' : 'suspended';
        CM_DB.save();
        AWSService.dbEvent('UpdateItem', 'CM_Users', `${u.id} -> status=${u.status}`);
        A().toast(`${u.name} is now ${u.status}.`, 'info');
        A().renderMain();
      });
    });

    document.querySelectorAll('[data-adm-del-user]').forEach(btn => {
      btn.addEventListener('click', () => {
        CM_DB.state.users = CM_DB.state.users.filter(x => x.id !== btn.dataset.admDelUser);
        CM_DB.save();
        A().toast('Customer account deleted.', 'info');
        A().renderMain();
      });
    });

    document.querySelectorAll('[data-adm-inv]').forEach(btn => {
      btn.addEventListener('click', () => openBookingInvoice(btn.dataset.admInv));
    });

    document.querySelectorAll('[data-adm-status]').forEach(sel => {
      sel.addEventListener('change', () => {
        const b = CM_DB.state.bookings.find(x => x.id === sel.dataset.admStatus);
        if (!b) return;
        b.status = sel.value;
        CM_DB.save();
        AWSService.dbEvent('UpdateItem', 'CM_Bookings', `${b.id} -> Admin override=${b.status}`);
        A().toast(`Booking ${b.id} set to ${b.status}.`, 'ok');
        A().renderMain();
      });
    });

    document.getElementById('admBkStatus')?.addEventListener('change', (e) => {
      A().state.adminBookingFilter = e.target.value;
      A().renderMain();
    });
    let t1;
    document.getElementById('admBkSearch')?.addEventListener('input', (e) => {
      clearTimeout(t1);
      t1 = setTimeout(() => { A().state.adminBookingQuery = e.target.value; A().renderMain(); }, 220);
    });
    let t2;
    document.getElementById('admUserSearch')?.addEventListener('input', (e) => {
      clearTimeout(t2);
      t2 = setTimeout(() => { A().state.adminUserQuery = e.target.value; A().renderMain(); }, 220);
    });
  }

  global.CM_Dashboards = {
    renderDashboard,
    bindDashboardEvents
  };
})(window);
