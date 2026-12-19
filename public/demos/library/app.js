(function () {
  const STORAGE_KEY = 'lms_demo_state_v1'
  const SESSION_KEY = 'lms_demo_session_v1'

  function addDaysIso(days) {
    const d = new Date()
    d.setDate(d.getDate() + days)
    return d.toISOString().slice(0, 10)
  }

  function nowTimestamp() {
    return new Date().toISOString().slice(0, 19).replace('T', ' ')
  }

  function getSeedState() {
    return {
      books: [
        {
          isbn: '6900152484440',
          title: 'V for Vendetta',
          author: 'Alan Moore',
          category: 'Comics',
          price: 299,
          copies: 13,
        },
        {
          isbn: '9782616052277',
          title: 'X-Men: God Loves, Man Kills',
          author: 'Chris',
          category: 'Comics',
          price: 399,
          copies: 33,
        },
        {
          isbn: '9783161484100',
          title: 'Mike Tyson : Undisputed Truth',
          author: 'Larry Sloman, Mike Tyson',
          category: 'Sports',
          price: 299,
          copies: 19,
        },
        {
          isbn: '9789996245442',
          title: 'When Breath Becomes Air',
          author: 'Paul Kalanithi',
          category: 'Medical',
          price: 515,
          copies: 9,
        },
        {
          isbn: '9885691200700',
          title: 'The Great Gatsby',
          author: 'F. Scott Fitzgerald',
          category: 'Fiction',
          price: 420,
          copies: 19,
        },
      ],
      librarians: [{ id: 1, username: 'harry', password: 'librarian' }],
      members: [
        {
          id: 1,
          username: 'alex',
          password: 'member123',
          name: 'Alex Mercer',
          email: 'alex@library.demo',
          balance: 1500,
        },
      ],
      pendingRegistrations: [
        {
          username: 'christine',
          password: 'password',
          name: 'Christine',
          email: 'christine400eer@gmail.com',
          balance: 999,
          time: '2021-03-21 08:29:00',
        },
        {
          username: 'steeve',
          password: 'password',
          name: 'Steeve Rogers',
          email: 'thisissteeve69@gmail.com',
          balance: 1500,
          time: '2021-03-21 12:14:53',
        },
      ],
      pendingBookRequests: [],
      bookIssueLog: [
        {
          issue_id: 1,
          member: 'alex',
          book_isbn: '9885691200700',
          due_date: addDaysIso(5),
          last_reminded: null,
        },
      ],
      nextIssueId: 2,
      nextRequestId: 1,
      nextMemberId: 2,
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) return JSON.parse(raw)
    } catch {
      // ignore
    }
    const seeded = getSeedState()
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded))
    return seeded
  }

  function saveState(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }

  function loadSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  }

  function saveSession(session) {
    if (!session) sessionStorage.removeItem(SESSION_KEY)
    else sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
  }

  function fmt(num) {
    return Number(num || 0).toLocaleString('en-US')
  }

  function daysDiffFromToday(dateStr) {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const target = new Date(dateStr + 'T00:00:00')
    return Math.round((today.getTime() - target.getTime()) / (1000 * 60 * 60 * 24))
  }

  function applyStyles(hrefs) {
    document.head.querySelectorAll('link[data-lms-style="1"]').forEach((el) => el.remove())
    hrefs.forEach((h) => {
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.type = 'text/css'
      link.href = h
      link.setAttribute('data-lms-style', '1')
      document.head.appendChild(link)
    })
  }

  function getRoute() {
    return (window.location.hash || '#/').replace(/^#/, '') || '/'
  }

  function go(route) {
    window.location.hash = '#' + route
  }

  function renderPublicHeader(rootPrefix) {
    return `
      <header>
        <a href="#/">
          <div id="cd-logo">
            <img src="${rootPrefix}img/ic_logo2.svg" alt="Logo" width="40" height="40" />
            <p>Library Management System</p>
          </div>
        </a>
      </header>
    `
  }

  function renderMemberHeader(username, balance, route) {
    return `
      <header>
        <div id="cd-logo">
          <a href="#/member/home">
            <img src="member/img/ic_logo2.svg" alt="Logo" width="40" height="40" />
            <p>Library Management System</p>
          </a>
        </div>
        <div class="header-right">
          <a href="#/member/home" class="nav-link-pill ${route === '/member/home' ? 'active' : ''}">Browse Catalog</a>
          <a href="#/member/my-books" class="nav-link-pill ${route === '/member/my-books' ? 'active' : ''}">My Books</a>
          <span class="balance-pill">Balance: Rs. ${fmt(balance)}</span>
          <div class="dropdown">
            <button class="dropbtn" type="button">
              <p id="librarian-name">${esc(username)}</p>
            </button>
            <div class="dropdown-content">
              <a>Balance: Rs. ${fmt(balance)}</a>
              <a href="#/member/home">Browse Catalog</a>
              <a href="#/member/my-books">My Books</a>
              <a href="#/logout" id="logout-link">Logout</a>
            </div>
          </div>
        </div>
      </header>
      ${
        route !== '/member/home'
          ? `<div class="subnav-bar"><a href="#/member/home" class="btn-back">&larr; Back to Catalog</a></div>`
          : ''
      }
    `
  }

  function renderLibrarianHeader(username, route) {
    return `
      <header>
        <div id="cd-logo">
          <a href="#/librarian/home">
            <img src="librarian/img/ic_logo2.svg" alt="Logo" width="40" height="40" />
            <p>Library Management System</p>
          </a>
        </div>
        <div class="header-right">
          <span class="role-pill">Librarian Portal</span>
          <div class="dropdown">
            <button class="dropbtn" type="button">
              <p id="librarian-name">${esc(username)}</p>
            </button>
            <div class="dropdown-content">
              <a href="#/librarian/home">Dashboard</a>
              <a href="#/librarian/books">Book Catalog</a>
              <a href="#/logout" id="logout-link">Logout</a>
            </div>
          </div>
        </div>
      </header>
      ${
        route !== '/librarian/home'
          ? `<div class="subnav-bar"><a href="#/librarian/home" class="btn-back">&larr; Back to Dashboard</a></div>`
          : ''
      }
    `
  }

  let flash = null // { type: 'success' | 'error', text: string }

  function renderFeedback(f) {
    if (!f) return ''
    if (f.type === 'success') {
      return `<div class="success-message" style="display:block;"><p>${esc(f.text)}</p></div>`
    }
    return `<div class="error-message" style="display:block;"><p>${esc(f.text)}</p></div>`
  }

  function render() {
    const app = document.getElementById('app')
    const state = loadState()
    let session = loadSession()
    const route = getRoute()

    if (route === '/logout') {
      saveSession(null)
      flash = null
      go('/')
      return
    }

    // Redirect logged-in users away from portal/login pages
    if ((route === '/' || route === '/member/login' || route === '/librarian/login') && session) {
      if (session.type === 'librarian') {
        go('/librarian/home')
        return
      }
      if (session.type === 'member') {
        go('/member/home')
        return
      }
    }

    // Guards
    if (route.startsWith('/member/') && route !== '/member/login' && route !== '/member/register') {
      if (!session || session.type !== 'member') {
        go('/member/login')
        return
      }
    }
    if (route.startsWith('/librarian/') && route !== '/librarian/login') {
      if (!session || session.type !== 'librarian') {
        go('/librarian/login')
        return
      }
    }

    const activeFlash = flash
    flash = null

    // 1. PORTAL SELECTION
    if (route === '/') {
      document.title = 'LMS — Select Portal'
      applyStyles(['css/global_styles.css', 'css/header_style.css', 'css/index_style.css'])
      app.innerHTML = `
        ${renderPublicHeader('')}
        <div class="portal-wrapper">
          <div class="portal-hero">
            <h1>Welcome to the Library Portal</h1>
            <p>Choose your role below to sign in, browse the collection, or manage library operations.</p>
          </div>
          <div id="allTheThings">
            <a class="portal-card" href="#/member/login">
              <div class="portal-card-icon">
                <img src="img/ic_membership.svg" alt="Member Login" />
              </div>
              <h2>Member Portal</h2>
              <p>Search available books, submit borrow requests, check your account balance, and manage returns.</p>
              <span class="portal-cta">Member Sign In &rarr;</span>
            </a>
            <a class="portal-card" id="librarian-link" href="#/librarian/login">
              <div class="portal-card-icon">
                <img src="img/ic_librarian2.svg" alt="Librarian Login" />
              </div>
              <h2>Librarian Portal</h2>
              <p>Manage book inventory, approve pending book requests and member signups, and send due reminders.</p>
              <span class="portal-cta">Librarian Sign In &rarr;</span>
            </a>
          </div>
        </div>
      `
      return
    }

    // 2. MEMBER LOGIN
    if (route === '/member/login') {
      document.title = 'LMS — Member Login'
      applyStyles([
        'css/global_styles.css',
        'css/header_style.css',
        'css/form_styles.css',
        'member/css/index_style.css',
      ])
      app.innerHTML = `
        ${renderPublicHeader('')}
        <form class="cd-form" id="member-login-form">
          <legend>Member Sign In</legend>
          <p style="margin:-1rem 0 2rem 0; color:#64748b; font-size:1.4rem;">Sign in to browse the catalog and manage your borrowed books.</p>
          ${renderFeedback(activeFlash)}
          <div class="icon">
            <input class="m-user" type="text" id="m_user" placeholder="Username" required />
          </div>
          <div class="icon">
            <input class="m-pass" type="password" id="m_pass" placeholder="Password" required />
          </div>
          <input type="submit" value="Sign In" style="width:100%;" />
          <div class="demo-quick-fill">
            <span>Demo Member: <strong>alex</strong> / <strong>member123</strong></span>
            <button type="button" class="demo-quick-btn" id="fill-member-btn">Auto-Fill &amp; Login</button>
          </div>
          <div style="text-align:center; margin-top:2.2rem; padding-top:1.6rem; border-top:1px solid #e2e8f0; font-size:1.4rem;">
            <p style="margin:0 0 1rem 0; color:#475569;">Don't have an account? <a href="#/member/register" style="font-weight:600; color:#2563eb;">Register Now</a></p>
            <a href="#/" style="color:#64748b; font-weight:500;">&larr; Back to Portal Selection</a>
          </div>
        </form>
      `
      const loginMember = (u, p) => {
        const member = state.members.find((m) => m.username === u && m.password === p)
        if (!member) {
          flash = { type: 'error', text: 'Invalid details or Account has not been activated yet!' }
          render()
          return
        }
        if (member.balance < 0) {
          flash = {
            type: 'error',
            text: 'Your account has been suspended. Please contact librarian for further information!',
          }
          render()
          return
        }
        saveSession({ type: 'member', username: member.username })
        go('/member/home')
      }
      document.getElementById('member-login-form').onsubmit = (e) => {
        e.preventDefault()
        loginMember(
          document.getElementById('m_user').value.trim(),
          document.getElementById('m_pass').value,
        )
      }
      document.getElementById('fill-member-btn').onclick = () => loginMember('alex', 'member123')
      return
    }

    // 3. MEMBER REGISTER
    if (route === '/member/register') {
      document.title = 'LMS — Member Registration'
      applyStyles([
        'css/global_styles.css',
        'css/header_style.css',
        'css/form_styles.css',
        'member/css/register_style.css',
      ])
      app.innerHTML = `
        ${renderPublicHeader('')}
        <form class="cd-form" id="member-reg-form">
          <legend>Create Member Account</legend>
          <p style="margin:-1rem 0 2rem 0; color:#64748b; font-size:1.4rem;">Fill out the form below. New memberships require a minimum deposit of Rs. 500 and librarian approval.</p>
          ${renderFeedback(activeFlash)}
          <div class="icon">
            <input class="m-name" type="text" id="r_name" placeholder="Full Name" required />
          </div>
          <div class="icon">
            <input class="m-email" type="email" id="r_email" placeholder="Email Address" required />
          </div>
          <div class="icon">
            <input class="m-user" type="text" id="r_user" placeholder="Choose a Username" required />
          </div>
          <div class="icon">
            <input class="m-pass" type="password" id="r_pass" placeholder="Password" required />
          </div>
          <div class="icon">
            <input class="m-balance" type="number" id="r_balance" min="500" placeholder="Initial Balance (Min. Rs. 500)" required />
          </div>
          <input type="submit" value="Submit Registration" style="width:100%;" />
          <div style="text-align:center; margin-top:2rem; padding-top:1.6rem; border-top:1px solid #e2e8f0; font-size:1.4rem;">
            <a href="#/member/login" style="color:#64748b; font-weight:500;">&larr; Already registered? Sign In</a>
          </div>
        </form>
      `
      document.getElementById('member-reg-form').onsubmit = (e) => {
        e.preventDefault()
        const name = document.getElementById('r_name').value.trim()
        const email = document.getElementById('r_email').value.trim()
        const username = document.getElementById('r_user').value.trim()
        const password = document.getElementById('r_pass').value
        const balance = parseInt(document.getElementById('r_balance').value, 10) || 0

        if (balance < 500) {
          flash = { type: 'error', text: 'Initial balance must be at least 500 in order to create an account' }
          render()
          return
        }
        const userTaken =
          state.members.some((m) => m.username === username) ||
          state.pendingRegistrations.some((p) => p.username === username)
        if (userTaken) {
          flash = { type: 'error', text: 'The username you entered is already taken' }
          render()
          return
        }
        const emailTaken =
          state.members.some((m) => m.email === email) ||
          state.pendingRegistrations.some((p) => p.email === email)
        if (emailTaken) {
          flash = { type: 'error', text: 'An account is already registered with that email' }
          render()
          return
        }
        state.pendingRegistrations.push({
          username,
          password,
          name,
          email,
          balance,
          time: nowTimestamp(),
        })
        saveState(state)
        flash = {
          type: 'success',
          text: 'Details submitted! Sign in as Librarian (harry / librarian) to verify this registration.',
        }
        render()
      }
      return
    }

    // 4. MEMBER HOME (BROWSE & REQUEST)
    if (route === '/member/home') {
      const member = state.members.find((m) => m.username === session.username)
      if (!member) {
        saveSession(null)
        go('/member/login')
        return
      }
      document.title = 'LMS — Browse Available Books'
      applyStyles([
        'css/global_styles.css',
        'member/css/header_member_style.css',
        'member/css/home_style.css',
        'css/custom_radio_button_style.css',
      ])
      const sortedBooks = [...state.books].sort((a, b) => a.title.localeCompare(b.title))
      const categories = [...new Set(sortedBooks.map((b) => b.category))].sort()

      app.innerHTML = `
        ${renderMemberHeader(member.username, member.balance, route)}
        ${
          sortedBooks.length === 0
            ? `<div class="empty-state-card"><h2>No Books Available</h2><p>There are currently no books in the library catalog.</p></div>`
            : `<form class="cd-form" id="member-request-form">
                <legend>Browse &amp; Request Available Books</legend>
                ${renderFeedback(activeFlash)}
                <div class="lms-toolbar">
                  <div class="lms-search-box">
                    <input type="text" id="bookSearch" class="lms-search-input" placeholder="Search books by title, author, or ISBN..." />
                  </div>
                  <select id="categoryFilter" class="lms-filter-select">
                    <option value="">All Categories</option>
                    ${categories.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
                  </select>
                  <span class="lms-count-badge" id="bookCountBadge">Showing ${sortedBooks.length} of ${sortedBooks.length} books</span>
                </div>
                <table id="booksTable" width="100%" cellpadding="10" cellspacing="10">
                  <thead>
                    <tr>
                      <th style="width:48px;"></th>
                      <th>ISBN</th>
                      <th>Book Title</th>
                      <th>Author</th>
                      <th>Category</th>
                      <th>Security Deposit</th>
                      <th>Availability</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${sortedBooks
                      .map((b) => {
                        const stockBadge =
                          b.copies > 0
                            ? `<span class="badge badge-success">${b.copies} Available</span>`
                            : `<span class="badge badge-danger">Out of Stock</span>`
                        return `
                          <tr class="book-row book-row-clickable" data-category="${esc(b.category)}">
                            <td>
                              <label class="control control--radio">
                                <input type="radio" name="rd_book" value="${esc(b.isbn)}" />
                                <div class="control__indicator"></div>
                              </label>
                            </td>
                            <td><span class="isbn-code">${esc(b.isbn)}</span></td>
                            <td><strong>${esc(b.title)}</strong></td>
                            <td>${esc(b.author)}</td>
                            <td><span class="badge badge-category">${esc(b.category)}</span></td>
                            <td><span class="price-tag">Rs. ${fmt(b.price)}</span></td>
                            <td>${stockBadge}</td>
                          </tr>
                        `
                      })
                      .join('')}
                  </tbody>
                </table>
                <div style="margin-top:2.4rem; overflow:hidden;">
                  <input type="submit" value="Request Selected Book" />
                </div>
              </form>`
        }
      `
      if (sortedBooks.length > 0) {
        document.querySelectorAll('#booksTable tbody tr.book-row').forEach((row) => {
          row.onclick = (e) => {
            if (e.target.closest('label')) return
            const rb = row.querySelector('input[type="radio"]')
            if (rb) rb.checked = true
          }
        })
        const filter = () => {
          const q = document.getElementById('bookSearch').value.toLowerCase()
          const cat = document.getElementById('categoryFilter').value.toLowerCase()
          const rows = document.querySelectorAll('#booksTable tbody tr.book-row')
          let visible = 0
          rows.forEach((row) => {
            const match =
              (!q || row.textContent.toLowerCase().includes(q)) &&
              (!cat || (row.getAttribute('data-category') || '').toLowerCase() === cat)
            row.style.display = match ? '' : 'none'
            if (match) visible++
          })
          document.getElementById('bookCountBadge').textContent = `Showing ${visible} of ${rows.length} books`
        }
        document.getElementById('bookSearch').oninput = filter
        document.getElementById('categoryFilter').onchange = filter

        document.getElementById('member-request-form').onsubmit = (e) => {
          e.preventDefault()
          const selected = document.querySelector('input[name="rd_book"]:checked')
          if (!selected) {
            flash = { type: 'error', text: 'Please select a book to issue' }
            render()
            return
          }
          const isbn = selected.value
          const book = state.books.find((b) => b.isbn === isbn)
          if (!book || book.copies <= 0) {
            flash = { type: 'error', text: 'No copies of the selected book are available' }
            render()
            return
          }
          if (state.pendingBookRequests.some((r) => r.member === member.username)) {
            flash = { type: 'error', text: 'You can only request one book at a time' }
            render()
            return
          }
          const issued = state.bookIssueLog.filter((l) => l.member === member.username)
          if (issued.length >= 3) {
            flash = { type: 'error', text: 'You cannot issue more than 3 books at a time' }
            render()
            return
          }
          if (issued.some((l) => l.book_isbn === isbn)) {
            flash = { type: 'error', text: 'You have already issued a copy of this book' }
            render()
            return
          }
          if (member.balance < book.price) {
            flash = { type: 'error', text: 'You do not have sufficient balance to issue this book' }
            render()
            return
          }
          state.pendingBookRequests.push({
            request_id: state.nextRequestId++,
            member: member.username,
            book_isbn: isbn,
            time: nowTimestamp(),
          })
          saveState(state)
          flash = {
            type: 'success',
            text: "Selected book has been requested. Soon you'll be notified when the book is issued to your account!",
          }
          render()
        }
      }
      return
    }

    // 5. MEMBER MY BOOKS
    if (route === '/member/my-books') {
      const member = state.members.find((m) => m.username === session.username)
      if (!member) {
        saveSession(null)
        go('/member/login')
        return
      }
      document.title = 'LMS — My Issued Books'
      applyStyles([
        'css/global_styles.css',
        'member/css/header_member_style.css',
        'css/form_styles.css',
        'css/custom_checkbox_style.css',
        'member/css/my_books_style.css',
      ])
      const issued = state.bookIssueLog
        .filter((l) => l.member === member.username)
        .sort((a, b) => a.due_date.localeCompare(b.due_date))

      app.innerHTML = `
        ${renderMemberHeader(member.username, member.balance, route)}
        ${
          issued.length === 0
            ? `<div class="cd-form cd-form-wide">
                ${renderFeedback(activeFlash)}
                <div style="text-align:center; padding: 2.4rem 1rem;">
                  <h2 style="margin:0 0 0.6rem 0; color:#0f172a;">No Issued Books Right Now</h2>
                  <p style="margin:0 0 1.8rem 0; color:#64748b;">You don't have any borrowed books checked out under your account.</p>
                  <a href="#/member/home" style="display:inline-block; background:#2563eb; color:#fff; padding:1rem 2rem; border-radius:8px; font-weight:600; font-size:1.4rem;">Browse Book Catalog &rarr;</a>
                </div>
              </div>`
            : `<form class="cd-form cd-form-wide" id="return-books-form">
                <legend>My Issued Books</legend>
                ${renderFeedback(activeFlash)}
                <table width="100%" cellpadding="10" cellspacing="10">
                  <thead>
                    <tr>
                      <th style="width:48px;"></th>
                      <th>ISBN</th>
                      <th>Book Title</th>
                      <th>Author</th>
                      <th>Category</th>
                      <th>Due Date &amp; Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${issued
                      .map((item) => {
                        const book = state.books.find((b) => b.isbn === item.book_isbn) || {
                          title: 'Unknown',
                          author: '-',
                          category: '-',
                        }
                        const diff = daysDiffFromToday(item.due_date)
                        let statusPill = `<span class="badge badge-success">${Math.abs(diff)}d remaining</span>`
                        if (diff > 0) statusPill = `<span class="badge badge-danger">Overdue by ${diff}d</span>`
                        else if (diff === 0) statusPill = `<span class="badge badge-warning">Due Today</span>`
                        return `
                          <tr>
                            <td>
                              <label class="control control--checkbox">
                                <input type="checkbox" name="ret_isbn" value="${esc(item.book_isbn)}" />
                                <div class="control__indicator"></div>
                              </label>
                            </td>
                            <td><span class="isbn-code">${esc(item.book_isbn)}</span></td>
                            <td><strong>${esc(book.title)}</strong></td>
                            <td>${esc(book.author)}</td>
                            <td><span class="badge badge-category">${esc(book.category)}</span></td>
                            <td><span style="margin-right:8px; font-weight:500;">${esc(item.due_date)}</span> ${statusPill}</td>
                          </tr>
                        `
                      })
                      .join('')}
                  </tbody>
                </table>
                <div style="margin-top:2.4rem; overflow:hidden;">
                  <input type="submit" value="Return Selected Books" style="float:right;" />
                </div>
              </form>`
        }
      `
      if (issued.length > 0) {
        document.getElementById('return-books-form').onsubmit = (e) => {
          e.preventDefault()
          const checked = [...document.querySelectorAll('input[name="ret_isbn"]:checked')].map(
            (el) => el.value,
          )
          if (checked.length === 0) {
            flash = { type: 'error', text: 'Please select a book to return' }
            render()
            return
          }
          let count = 0
          checked.forEach((isbn) => {
            const idx = state.bookIssueLog.findIndex(
              (l) => l.member === member.username && l.book_isbn === isbn,
            )
            if (idx === -1) return
            const entry = state.bookIssueLog[idx]
            const book = state.books.find((b) => b.isbn === isbn)
            const diff = daysDiffFromToday(entry.due_date)
            state.bookIssueLog.splice(idx, 1)
            if (book) {
              // MySQL return_book trigger
              member.balance += book.price
              book.copies += 1
              if (diff > 0) {
                const penalty = Math.min(book.price, 5 * diff)
                member.balance -= penalty
              }
            }
            count++
          })
          saveState(state)
          flash = {
            type: 'success',
            text: `Successfully returned ${count} book(s). Your security deposit has been refunded.`,
          }
          render()
        }
      }
      return
    }

    // 6. LIBRARIAN LOGIN
    if (route === '/librarian/login') {
      document.title = 'LMS — Librarian Login'
      applyStyles([
        'css/global_styles.css',
        'css/header_style.css',
        'css/form_styles.css',
        'librarian/css/index_style.css',
      ])
      app.innerHTML = `
        ${renderPublicHeader('')}
        <form class="cd-form" id="librarian-login-form">
          <legend>Librarian Sign In</legend>
          <p style="margin:-1rem 0 2rem 0; color:#64748b; font-size:1.4rem;">Enter your staff credentials to access the management dashboard.</p>
          ${renderFeedback(activeFlash)}
          <div class="icon">
            <input class="l-user" type="text" id="l_user" placeholder="Librarian Username" required />
          </div>
          <div class="icon">
            <input class="l-pass" type="password" id="l_pass" placeholder="Password" required />
          </div>
          <input type="submit" value="Sign In to Dashboard" style="width:100%;" />
          <div class="demo-quick-fill">
            <span>Demo Staff: <strong>harry</strong> / <strong>librarian</strong></span>
            <button type="button" class="demo-quick-btn" id="fill-lib-btn">Auto-Fill &amp; Login</button>
          </div>
          <div style="text-align:center; margin-top:2rem; padding-top:1.6rem; border-top:1px solid #e2e8f0;">
            <a href="#/" style="color:#64748b; font-weight:500; font-size:1.4rem;">&larr; Back to Portal Selection</a>
          </div>
        </form>
      `
      const loginLib = (u, p) => {
        const staff = state.librarians.find((l) => l.username === u && l.password === p)
        if (!staff) {
          flash = { type: 'error', text: 'Invalid username/password combination' }
          render()
          return
        }
        saveSession({ type: 'librarian', username: staff.username })
        go('/librarian/home')
      }
      document.getElementById('librarian-login-form').onsubmit = (e) => {
        e.preventDefault()
        loginLib(
          document.getElementById('l_user').value.trim(),
          document.getElementById('l_pass').value,
        )
      }
      document.getElementById('fill-lib-btn').onclick = () => loginLib('harry', 'librarian')
      return
    }

    // 7. LIBRARIAN DASHBOARD
    if (route === '/librarian/home') {
      document.title = 'LMS — Librarian Dashboard'
      applyStyles([
        'css/global_styles.css',
        'librarian/css/header_librarian_style.css',
        'librarian/css/home_style.css',
      ])
      const totalTitles = state.books.length
      const totalCopies = state.books.reduce((acc, b) => acc + (Number(b.copies) || 0), 0)
      const totalMembers = state.members.length
      const totalIssued = state.bookIssueLog.length
      const pendingReq = state.pendingBookRequests.length
      const pendingReg = state.pendingRegistrations.length

      app.innerHTML = `
        ${renderLibrarianHeader(session.username, route)}
        <div class="dashboard-wrapper">
          <div class="dashboard-welcome">
            <div>
              <h1>Librarian Dashboard</h1>
              <p>Overview of library inventory, member activity, and pending approvals.</p>
            </div>
          </div>

          <div class="kpi-grid">
            <div class="kpi-card">
              <span class="kpi-label">Book Titles</span>
              <span class="kpi-value">${fmt(totalTitles)}</span>
              <span class="kpi-sub">${fmt(totalCopies)} total copies in stock</span>
            </div>
            <div class="kpi-card">
              <span class="kpi-label">Active Members</span>
              <span class="kpi-value">${fmt(totalMembers)}</span>
              <span class="kpi-sub">Verified library accounts</span>
            </div>
            <div class="kpi-card">
              <span class="kpi-label">Books Issued</span>
              <span class="kpi-value">${fmt(totalIssued)}</span>
              <span class="kpi-sub">Currently borrowed</span>
            </div>
            <div class="kpi-card ${pendingReq > 0 ? 'kpi-alert' : ''}">
              <span class="kpi-label">Book Requests</span>
              <span class="kpi-value">${fmt(pendingReq)}</span>
              <span class="kpi-sub">${pendingReq > 0 ? 'Awaiting approval' : 'All caught up'}</span>
            </div>
            <div class="kpi-card ${pendingReg > 0 ? 'kpi-alert' : ''}">
              <span class="kpi-label">New Signups</span>
              <span class="kpi-value">${fmt(pendingReg)}</span>
              <span class="kpi-sub">${pendingReg > 0 ? 'Pending verification' : 'No pending signups'}</span>
            </div>
          </div>

          <h2 class="section-heading">Quick Actions &amp; Management</h2>
          <div id="allTheThings">
            <a class="action-card" href="#/librarian/books">
              <div>
                <h3>Display Available Books</h3>
                <p>Browse and search the complete library catalog with live category filters.</p>
              </div>
              <span class="action-link">View Catalog &rarr;</span>
            </a>
            <a class="action-card" href="#/librarian/insert">
              <div>
                <h3>Insert New Book Record</h3>
                <p>Register a new book title, ISBN, category, price, and initial stock count.</p>
              </div>
              <span class="action-link">Add Book &rarr;</span>
            </a>
            <a class="action-card" href="#/librarian/copies">
              <div>
                <h3>Update Copies of a Book</h3>
                <p>Quickly select an existing book and add newly arrived copies to inventory.</p>
              </div>
              <span class="action-link">Update Stock &rarr;</span>
            </a>
            <a class="action-card" href="#/librarian/delete">
              <div>
                <h3>Delete Book Records</h3>
                <p>Search and remove discontinued or obsolete book records from the catalog.</p>
              </div>
              <span class="action-link">Manage Removals &rarr;</span>
            </a>
            <a class="action-card" href="#/librarian/requests">
              <div>
                <div class="action-card-header">
                  <h3>Pending Book Requests</h3>
                  ${pendingReq > 0 ? `<span class="action-badge">${pendingReq} Pending</span>` : ''}
                </div>
                <p>Review, approve, or reject member requests to borrow books.</p>
              </div>
              <span class="action-link">Review Requests &rarr;</span>
            </a>
            <a class="action-card" href="#/librarian/registrations">
              <div>
                <div class="action-card-header">
                  <h3>Pending Registrations</h3>
                  ${pendingReg > 0 ? `<span class="action-badge">${pendingReg} Pending</span>` : ''}
                </div>
                <p>Verify new member applications and initial security deposits.</p>
              </div>
              <span class="action-link">Verify Members &rarr;</span>
            </a>
            <a class="action-card" href="#/librarian/balance">
              <div>
                <h3>Update Member Balance</h3>
                <p>Top up a member's account balance or restore suspended accounts.</p>
              </div>
              <span class="action-link">Add Balance &rarr;</span>
            </a>
            <a class="action-card" href="#/librarian/reminders">
              <div>
                <h3>Today's Reminders</h3>
                <p>Check overdue issued books and dispatch automated email reminders.</p>
              </div>
              <span class="action-link">Run Due Check &rarr;</span>
            </a>
          </div>
        </div>
      `
      return
    }

    // 8. LIBRARIAN DISPLAY BOOKS
    if (route === '/librarian/books') {
      document.title = 'LMS — Book Catalog'
      applyStyles([
        'css/global_styles.css',
        'librarian/css/header_librarian_style.css',
        'member/css/home_style.css',
      ])
      const sortedBooks = [...state.books].sort((a, b) => a.title.localeCompare(b.title))
      const categories = [...new Set(sortedBooks.map((b) => b.category))].sort()

      app.innerHTML = `
        ${renderLibrarianHeader(session.username, route)}
        <form class="cd-form" onsubmit="return false;">
          <legend>Available Books Catalog</legend>
          <div class="lms-toolbar">
            <div class="lms-search-box">
              <input type="text" id="bookSearch" class="lms-search-input" placeholder="Search books by title, author, or ISBN..." />
            </div>
            <select id="categoryFilter" class="lms-filter-select">
              <option value="">All Categories</option>
              ${categories.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
            </select>
            <span class="lms-count-badge" id="bookCountBadge">Showing ${sortedBooks.length} of ${sortedBooks.length} books</span>
          </div>
          <table id="booksTable" width="100%" cellpadding="10" cellspacing="10">
            <thead>
              <tr>
                <th>ISBN</th>
                <th>Book Title</th>
                <th>Author</th>
                <th>Category</th>
                <th>Price</th>
                <th>Copies</th>
              </tr>
            </thead>
            <tbody>
              ${sortedBooks
                .map(
                  (b) => `
                  <tr class="book-row" data-category="${esc(b.category)}">
                    <td><span class="isbn-code">${esc(b.isbn)}</span></td>
                    <td><strong>${esc(b.title)}</strong></td>
                    <td>${esc(b.author)}</td>
                    <td><span class="badge badge-category">${esc(b.category)}</span></td>
                    <td><span class="price-tag">Rs. ${fmt(b.price)}</span></td>
                    <td>${
                      b.copies > 0
                        ? `<span class="badge badge-success">${b.copies} Available</span>`
                        : `<span class="badge badge-danger">Out of Stock</span>`
                    }</td>
                  </tr>
                `,
                )
                .join('')}
            </tbody>
          </table>
        </form>
      `
      const filter = () => {
        const q = document.getElementById('bookSearch').value.toLowerCase()
        const cat = document.getElementById('categoryFilter').value.toLowerCase()
        const rows = document.querySelectorAll('#booksTable tbody tr.book-row')
        let visible = 0
        rows.forEach((row) => {
          const match =
            (!q || row.textContent.toLowerCase().includes(q)) &&
            (!cat || (row.getAttribute('data-category') || '').toLowerCase() === cat)
          row.style.display = match ? '' : 'none'
          if (match) visible++
        })
        document.getElementById('bookCountBadge').textContent = `Showing ${visible} of ${rows.length} books`
      }
      document.getElementById('bookSearch').oninput = filter
      document.getElementById('categoryFilter').onchange = filter
      return
    }

    // 9. LIBRARIAN INSERT BOOK
    if (route === '/librarian/insert') {
      document.title = 'LMS — Insert Book'
      applyStyles([
        'css/global_styles.css',
        'librarian/css/header_librarian_style.css',
        'css/form_styles.css',
        'librarian/css/insert_book_style.css',
      ])
      app.innerHTML = `
        ${renderLibrarianHeader(session.username, route)}
        <form class="cd-form" id="insert-book-form">
          <legend>Add New Book Details</legend>
          ${renderFeedback(activeFlash)}
          <div class="icon">
            <input class="b-isbn" id="b_isbn" type="number" placeholder="ISBN" required />
          </div>
          <div class="icon">
            <input class="b-title" id="b_title" type="text" placeholder="Book Title" required />
          </div>
          <div class="icon">
            <input class="b-author" id="b_author" type="text" placeholder="Author Name" required />
          </div>
          <div>
            <h4>Category</h4>
            <p class="cd-select icon">
              <select class="b-category" id="b_category">
                <option>History</option>
                <option>Comics</option>
                <option>Fiction</option>
                <option>Non-Fiction</option>
                <option>Biography</option>
                <option>Medical</option>
                <option>Fantasy</option>
                <option>Education</option>
                <option>Sports</option>
                <option>Technology</option>
                <option>Literature</option>
              </select>
            </p>
          </div>
          <div class="icon">
            <input class="b-price" id="b_price" type="number" min="1" placeholder="Price" required />
          </div>
          <div class="icon">
            <input class="b-copies" id="b_copies" type="number" min="0" placeholder="Number of Copies" required />
          </div>
          <input type="submit" value="Add book" style="width:100%;" />
        </form>
      `
      document.getElementById('insert-book-form').onsubmit = (e) => {
        e.preventDefault()
        const isbn = document.getElementById('b_isbn').value.trim()
        const title = document.getElementById('b_title').value.trim()
        const author = document.getElementById('b_author').value.trim()
        const category = document.getElementById('b_category').value
        const price = parseInt(document.getElementById('b_price').value, 10) || 0
        const copies = parseInt(document.getElementById('b_copies').value, 10) || 0

        if (state.books.some((b) => b.isbn === isbn)) {
          flash = { type: 'error', text: 'A book with that ISBN already exists' }
          render()
          return
        }
        state.books.push({ isbn, title, author, category, price, copies })
        saveState(state)
        flash = { type: 'success', text: 'New book record has been added' }
        render()
      }
      return
    }

    // 10. LIBRARIAN UPDATE COPIES
    if (route === '/librarian/copies') {
      document.title = 'LMS — Update Book Copies'
      applyStyles([
        'css/global_styles.css',
        'librarian/css/header_librarian_style.css',
        'css/form_styles.css',
        'librarian/css/update_copies_style.css',
      ])
      const sortedBooks = [...state.books].sort((a, b) => a.title.localeCompare(b.title))
      app.innerHTML = `
        ${renderLibrarianHeader(session.username, route)}
        <form class="cd-form" id="update-copies-form">
          <legend>Update Book Copies</legend>
          <p style="margin:-1rem 0 2rem 0; color:#64748b; font-size:1.4rem;">Select or type a book's ISBN below to add new copies to inventory.</p>
          ${renderFeedback(activeFlash)}
          <div class="icon">
            <input class="b-isbn" type="text" id="b_isbn" list="isbn_list" placeholder="Book ISBN (click or type to search books)" required />
            <datalist id="isbn_list">
              ${sortedBooks
                .map((b) => `<option value="${esc(b.isbn)}">${esc(b.title)} (Current stock: ${b.copies})</option>`)
                .join('')}
            </datalist>
          </div>
          <div class="icon">
            <input class="b-copies" type="number" id="b_copies" min="1" placeholder="Copies to add" required />
          </div>
          <input type="submit" value="Update Book Copies" style="width:100%;" />
        </form>
      `
      document.getElementById('update-copies-form').onsubmit = (e) => {
        e.preventDefault()
        const isbn = document.getElementById('b_isbn').value.trim()
        const add = parseInt(document.getElementById('b_copies').value, 10) || 0
        const book = state.books.find((b) => b.isbn === isbn)
        if (!book) {
          flash = { type: 'error', text: 'Invalid ISBN' }
          render()
          return
        }
        book.copies += add
        saveState(state)
        flash = { type: 'success', text: 'Number of book copies has been updated' }
        render()
      }
      return
    }

    // 11. LIBRARIAN DELETE BOOK
    if (route === '/librarian/delete') {
      document.title = 'LMS — Delete Book Records'
      applyStyles([
        'css/global_styles.css',
        'librarian/css/header_librarian_style.css',
        'member/css/home_style.css',
      ])
      const sortedBooks = [...state.books].sort((a, b) => a.title.localeCompare(b.title))
      const categories = [...new Set(sortedBooks.map((b) => b.category))].sort()

      app.innerHTML = `
        ${renderLibrarianHeader(session.username, route)}
        ${
          sortedBooks.length === 0
            ? `<div class="empty-state-card"><h2>No Books Available</h2><p>There are no book records in the catalog to delete.</p></div>`
            : `<form class="cd-form" onsubmit="return false;">
                <legend>Manage &amp; Delete Book Records</legend>
                ${renderFeedback(activeFlash)}
                <div class="lms-toolbar">
                  <div class="lms-search-box">
                    <input type="text" id="bookSearch" class="lms-search-input" placeholder="Search book to remove by title, author, or ISBN..." />
                  </div>
                  <select id="categoryFilter" class="lms-filter-select">
                    <option value="">All Categories</option>
                    ${categories.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
                  </select>
                  <span class="lms-count-badge" id="bookCountBadge">Showing ${sortedBooks.length} of ${sortedBooks.length} books</span>
                </div>
                <table id="booksTable" width="100%" cellpadding="10" cellspacing="10">
                  <thead>
                    <tr>
                      <th>ISBN</th>
                      <th>Book Title</th>
                      <th>Author</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Copies</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${sortedBooks
                      .map(
                        (b) => `
                        <tr class="book-row" data-category="${esc(b.category)}">
                          <td><span class="isbn-code">${esc(b.isbn)}</span></td>
                          <td><strong>${esc(b.title)}</strong></td>
                          <td>${esc(b.author)}</td>
                          <td><span class="badge badge-category">${esc(b.category)}</span></td>
                          <td><span class="price-tag">Rs. ${fmt(b.price)}</span></td>
                          <td><span class="badge badge-neutral">${b.copies} copies</span></td>
                          <td>
                            <button type="button" class="btn-danger-outline del-book-btn" data-isbn="${esc(b.isbn)}" data-title="${esc(b.title)}">Remove</button>
                          </td>
                        </tr>
                      `,
                      )
                      .join('')}
                  </tbody>
                </table>
              </form>`
        }
      `
      if (sortedBooks.length > 0) {
        const filter = () => {
          const q = document.getElementById('bookSearch').value.toLowerCase()
          const cat = document.getElementById('categoryFilter').value.toLowerCase()
          const rows = document.querySelectorAll('#booksTable tbody tr.book-row')
          let visible = 0
          rows.forEach((row) => {
            const match =
              (!q || row.textContent.toLowerCase().includes(q)) &&
              (!cat || (row.getAttribute('data-category') || '').toLowerCase() === cat)
            row.style.display = match ? '' : 'none'
            if (match) visible++
          })
          document.getElementById('bookCountBadge').textContent = `Showing ${visible} of ${rows.length} books`
        }
        document.getElementById('bookSearch').oninput = filter
        document.getElementById('categoryFilter').onchange = filter

        document.querySelectorAll('.del-book-btn').forEach((btn) => {
          btn.onclick = () => {
            const isbn = btn.getAttribute('data-isbn')
            const title = btn.getAttribute('data-title')
            if (!confirm(`Are you sure you want to permanently remove '${title}' (ISBN: ${isbn})?`)) return
            state.books = state.books.filter((b) => b.isbn !== isbn)
            state.pendingBookRequests = state.pendingBookRequests.filter((r) => r.book_isbn !== isbn)
            saveState(state)
            flash = { type: 'success', text: `Deleted book '${title}'` }
            render()
          }
        })
      }
      return
    }

    // 12. LIBRARIAN PENDING BOOK REQUESTS
    if (route === '/librarian/requests') {
      document.title = 'LMS — Pending Book Requests'
      applyStyles([
        'css/global_styles.css',
        'librarian/css/header_librarian_style.css',
        'css/form_styles.css',
        'css/custom_checkbox_style.css',
        'librarian/css/pending_book_requests_style.css',
      ])
      const reqs = state.pendingBookRequests
      app.innerHTML = `
        ${renderLibrarianHeader(session.username, route)}
        ${
          reqs.length === 0
            ? `<div class="cd-form cd-form-wide">
                ${renderFeedback(activeFlash)}
                <div style="text-align:center; padding: 2.4rem 1rem;">
                  <h2 style="margin:0 0 0.6rem 0; color:#0f172a;">No Pending Book Requests</h2>
                  <p style="margin:0; color:#64748b;">All member borrow requests have been processed.</p>
                </div>
              </div>`
            : `<form class="cd-form cd-form-wide" id="req-form">
                <legend>Pending Book Requests</legend>
                ${renderFeedback(activeFlash)}
                <table width="100%" cellpadding="10" cellspacing="10">
                  <thead>
                    <tr>
                      <th style="width:48px;"></th>
                      <th>Member</th>
                      <th>Book Title</th>
                      <th>ISBN</th>
                      <th>Requested At</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${reqs
                      .map((r) => {
                        const book = state.books.find((b) => b.isbn === r.book_isbn)
                        return `
                          <tr>
                            <td>
                              <label class="control control--checkbox">
                                <input type="checkbox" name="req_id" value="${r.request_id}" />
                                <div class="control__indicator"></div>
                              </label>
                            </td>
                            <td><strong>${esc(r.member)}</strong></td>
                            <td>${esc(book ? book.title : 'Unknown Title')}</td>
                            <td><span class="isbn-code">${esc(r.book_isbn)}</span></td>
                            <td style="color:#64748b;">${esc(r.time)}</td>
                          </tr>
                        `
                      })
                      .join('')}
                  </tbody>
                </table>
                <div style="display:flex; justify-content:flex-end; gap:1.2rem; margin-top:2.4rem;">
                  <input type="submit" value="Reject Selected" name="l_reject" id="btn-reject" />
                  <input type="submit" value="Approve & Issue" name="l_grant" id="btn-grant" />
                </div>
              </form>`
        }
      `
      if (reqs.length > 0) {
        let actionType = 'grant'
        document.getElementById('btn-reject').onclick = () => (actionType = 'reject')
        document.getElementById('btn-grant').onclick = () => (actionType = 'grant')
        document.getElementById('req-form').onsubmit = (e) => {
          e.preventDefault()
          const selectedIds = [...document.querySelectorAll('input[name="req_id"]:checked')].map((el) =>
            Number(el.value),
          )
          if (selectedIds.length === 0) {
            flash = { type: 'error', text: 'No request selected' }
            render()
            return
          }
          let count = 0
          selectedIds.forEach((id) => {
            const idx = state.pendingBookRequests.findIndex((r) => r.request_id === id)
            if (idx === -1) return
            const req = state.pendingBookRequests[idx]
            if (actionType === 'grant') {
              const member = state.members.find((m) => m.username === req.member)
              const book = state.books.find((b) => b.isbn === req.book_isbn)
              if (member && book && book.copies > 0) {
                // MySQL issue_book trigger
                state.bookIssueLog.push({
                  issue_id: state.nextIssueId++,
                  member: member.username,
                  book_isbn: book.isbn,
                  due_date: addDaysIso(7),
                  last_reminded: null,
                })
                member.balance -= book.price
                book.copies -= 1
              }
            }
            state.pendingBookRequests.splice(idx, 1)
            count++
          })
          saveState(state)
          flash = {
            type: 'success',
            text:
              actionType === 'grant'
                ? `Granted Successfully! ${count} request(s)`
                : `Successfully deleted ${count} request(s)`,
          }
          render()
        }
      }
      return
    }

    // 13. LIBRARIAN PENDING REGISTRATIONS
    if (route === '/librarian/registrations') {
      document.title = 'LMS — Pending Registrations'
      applyStyles([
        'css/global_styles.css',
        'librarian/css/header_librarian_style.css',
        'css/form_styles.css',
        'css/custom_checkbox_style.css',
        'librarian/css/pending_registrations_style.css',
      ])
      const regs = state.pendingRegistrations
      app.innerHTML = `
        ${renderLibrarianHeader(session.username, route)}
        ${
          regs.length === 0
            ? `<div class="cd-form cd-form-wide">
                ${renderFeedback(activeFlash)}
                <div style="text-align:center; padding: 2.4rem 1rem;">
                  <h2 style="margin:0 0 0.6rem 0; color:#0f172a;">No Pending Membership Registrations</h2>
                  <p style="margin:0; color:#64748b;">There are no new member signups awaiting verification right now.</p>
                </div>
              </div>`
            : `<form class="cd-form cd-form-wide" id="reg-form">
                <legend>Pending Membership Registrations</legend>
                ${renderFeedback(activeFlash)}
                <table width="100%" cellpadding="10" cellspacing="10">
                  <thead>
                    <tr>
                      <th style="width:48px;"></th>
                      <th>Username</th>
                      <th>Full Name</th>
                      <th>Email Address</th>
                      <th>Initial Deposit</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${regs
                      .map(
                        (r) => `
                        <tr>
                          <td>
                            <label class="control control--checkbox">
                              <input type="checkbox" name="reg_user" value="${esc(r.username)}" />
                              <div class="control__indicator"></div>
                            </label>
                          </td>
                          <td><strong>${esc(r.username)}</strong></td>
                          <td>${esc(r.name)}</td>
                          <td style="color:#475569;">${esc(r.email)}</td>
                          <td><span class="badge badge-success">Rs. ${fmt(r.balance)}</span></td>
                        </tr>
                      `,
                      )
                      .join('')}
                  </tbody>
                </table>
                <div style="display:flex; justify-content:flex-end; gap:1.2rem; margin-top:2.4rem;">
                  <input type="submit" value="Reject" name="l_delete" id="btn-del-reg" />
                  <input type="submit" value="Confirm Verification" name="l_confirm" id="btn-ok-reg" />
                </div>
              </form>`
        }
      `
      if (regs.length > 0) {
        let actionType = 'confirm'
        document.getElementById('btn-del-reg').onclick = () => (actionType = 'reject')
        document.getElementById('btn-ok-reg').onclick = () => (actionType = 'confirm')
        document.getElementById('reg-form').onsubmit = (e) => {
          e.preventDefault()
          const selected = [...document.querySelectorAll('input[name="reg_user"]:checked')].map(
            (el) => el.value,
          )
          if (selected.length === 0) {
            flash = { type: 'error', text: 'No registration selected' }
            render()
            return
          }
          let count = 0
          selected.forEach((username) => {
            const idx = state.pendingRegistrations.findIndex((r) => r.username === username)
            if (idx === -1) return
            const reg = state.pendingRegistrations[idx]
            if (actionType === 'confirm') {
              state.members.push({
                id: state.nextMemberId++,
                username: reg.username,
                password: reg.password,
                name: reg.name,
                email: reg.email,
                balance: reg.balance,
              })
            }
            state.pendingRegistrations.splice(idx, 1)
            count++
          })
          saveState(state)
          flash = {
            type: 'success',
            text:
              actionType === 'confirm'
                ? `Successfully added ${count} member(s)`
                : `Successfully deleted ${count} registration(s)`,
          }
          render()
        }
      }
      return
    }

    // 14. LIBRARIAN UPDATE BALANCE
    if (route === '/librarian/balance') {
      document.title = 'LMS — Update Member Balance'
      applyStyles([
        'css/global_styles.css',
        'librarian/css/header_librarian_style.css',
        'css/form_styles.css',
        'librarian/css/update_balance_style.css',
      ])
      const sortedMembers = [...state.members].sort((a, b) => a.username.localeCompare(b.username))
      app.innerHTML = `
        ${renderLibrarianHeader(session.username, route)}
        <form class="cd-form" id="balance-form">
          <legend>Update Member's Total Balance</legend>
          <p style="margin:-1rem 0 2rem 0; color:#64748b; font-size:1.4rem;">Select a member username to top up their library wallet balance.</p>
          ${renderFeedback(activeFlash)}
          <div class="icon">
            <input class="m-user" type="text" id="m_user" list="member_list" placeholder="Member username (click or type to search)" required />
            <datalist id="member_list">
              ${sortedMembers
                .map(
                  (m) =>
                    `<option value="${esc(m.username)}">${esc(m.name)} (Current Balance: Rs. ${m.balance})</option>`,
                )
                .join('')}
            </datalist>
          </div>
          <div class="icon">
            <input class="m-balance" type="number" id="m_balance" min="1" placeholder="Balance amount to add (Rs.)" required />
          </div>
          <input type="submit" value="Update Balance" style="width:100%;" />
        </form>
      `
      document.getElementById('balance-form').onsubmit = (e) => {
        e.preventDefault()
        const username = document.getElementById('m_user').value.trim()
        const add = parseInt(document.getElementById('m_balance').value, 10) || 0
        const member = state.members.find((m) => m.username === username)
        if (!member) {
          flash = { type: 'error', text: 'Invalid username' }
          render()
          return
        }
        member.balance += add
        saveState(state)
        flash = { type: 'success', text: `Balance successfully updated (New balance: Rs. ${fmt(member.balance)})` }
        render()
      }
      return
    }

    // 15. LIBRARIAN DUE REMINDERS
    if (route === '/librarian/reminders') {
      document.title = "LMS — Today's Reminders"
      applyStyles([
        'css/global_styles.css',
        'librarian/css/header_librarian_style.css',
        'css/form_styles.css',
      ])
      const dueList = state.bookIssueLog.filter((item) => daysDiffFromToday(item.due_date) >= 0)
      app.innerHTML = `
        ${renderLibrarianHeader(session.username, route)}
        <div class="cd-form cd-form-wide">
          <legend>Today's Due Reminders</legend>
          ${
            dueList.length === 0
              ? `<div style="text-align:center; padding:2.4rem 1rem;">
                  <h2 style="margin:0 0 0.6rem 0; color:#0f172a;">No Overdue Books Today</h2>
                  <p style="margin:0; color:#64748b;">All currently issued books are within their 7-day loan window.</p>
                </div>`
              : `<table width="100%">
                  <thead>
                    <tr>
                      <th>Issue ID</th>
                      <th>Member</th>
                      <th>Book</th>
                      <th>Due Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${dueList
                      .map((d) => {
                        const b = state.books.find((x) => x.isbn === d.book_isbn)
                        const diff = daysDiffFromToday(d.due_date)
                        return `
                          <tr>
                            <td>#${d.issue_id}</td>
                            <td><strong>${esc(d.member)}</strong></td>
                            <td>${esc(b ? b.title : d.book_isbn)}</td>
                            <td>${esc(d.due_date)}</td>
                            <td><span class="badge badge-danger">${diff === 0 ? 'Due Today' : `Overdue ${diff}d`}</span></td>
                          </tr>
                        `
                      })
                      .join('')}
                  </tbody>
                </table>`
          }
        </div>
      `
      return
    }

    go('/')
  }

  document.getElementById('reset-demo-btn').onclick = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(getSeedState()))
    sessionStorage.removeItem(SESSION_KEY)
    flash = { type: 'success', text: 'Demo database has been reset to initial state.' }
    if (getRoute() !== '/') go('/')
    else render()
  }

  window.addEventListener('hashchange', render)
  render()
})()
