import { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  can, isTech, invitationsForUser, unreadNotifications,
  internalUnreadTotal, unassignedTickets, ticketsAwaitingTriage,
  ticketsAwaitingValidation, touchPresence,
} from '../lib/domain';
import { getTheme, toggleTheme } from '../lib/theme';
import { Avatar, RoleBadge } from './ui';

export default function Layout({ children }) {
  const { user, groups, activeGroup, selectGroup, logout, tick } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [openMenu, setOpenMenu] = useState(null);   // chave do dropdown aberto
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setThemeState] = useState(getTheme());

  // presença online: marca atividade ao navegar e a cada minuto (v0.0.6)
  useEffect(() => {
    touchPresence(activeGroup.id, user.id);
    const iv = setInterval(() => touchPresence(activeGroup.id, user.id), 60_000);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeGroup.id, user.id, location.pathname]);

  const role = user.role;
  const tech = isTech(role);
  void tick; // recomputa os contadores a cada mutação
  const pendingInvites = invitationsForUser(user.id).length;
  const unread = unreadNotifications(activeGroup.id, user.id);
  const chatUnread = internalUnreadTotal(activeGroup, user); // canais + conversas individuais
  // fila = sem atribuição + (para o suporte) triagem e validação pendentes (v0.0.6)
  const poolCount = tech
    ? unassignedTickets(activeGroup.id).length +
      (role === 'suporte'
        ? ticketsAwaitingTriage(activeGroup.id).length + ticketsAwaitingValidation(activeGroup.id).length
        : 0)
    : 0;

  // ----- menus (sem ícones — minimalismo) -----
  const menus = [
    { key: 'painel', label: 'Painel', to: '/', end: true },
    {
      key: 'chamados',
      label: 'Chamados',
      badge: 0,
      items: [
        { to: '/tickets', label: 'Todos os chamados' },
        { to: '/tickets/new', label: 'Abrir chamado' },
        tech && { to: '/assigned', label: 'Atribuídos a mim' },
        tech && { to: '/pool', label: 'Fila de chamados', badge: poolCount, soft: true },
      ].filter(Boolean),
    },
    tech ? {
      key: 'equipe',
      label: 'Equipe',
      badge: chatUnread + pendingInvites,
      items: [
        { to: '/chat', label: 'Mensagens', badge: chatUnread },
        can.viewMembers(role) && { to: '/team', label: 'Equipe' },
        { to: '/invites', label: 'Convites', badge: pendingInvites },
        can.registerAttendance(role) && { to: '/attendances', label: 'Atendimentos' },
      ].filter(Boolean),
    } : {
      key: 'equipe',
      label: 'Mensagens',
      to: '/chat',
      badge: chatUnread,
    },
    (role === 'suporte' || role === 'dev') && {
      key: 'admin',
      label: 'Administração',
      badge: 0,
      items: role === 'suporte' ? [
        { to: '/categories', label: 'Categorias' },
        { to: '/systems', label: 'Sistemas' },
        { to: '/services', label: 'Serviços' },
        { to: '/cities', label: 'Cidades' },
        { to: '/slas', label: 'SLA' },
        { sep: true },
        { to: '/ranking', label: 'Ranking' },
        { to: '/audit', label: 'Auditoria' },
      ] : [
        { to: '/services', label: 'Serviços' },
      ],
    },
  ].filter(Boolean);

  const accountItems = [
    { to: '/profile', label: 'Meu perfil' },
    { to: '/groups', label: 'Meus grupos' },
    { sep: true },
    { action: 'logout', label: 'Sair' },
  ];

  const closeAll = () => { setOpenMenu(null); setMobileOpen(false); };
  const handleLogout = () => { closeAll(); logout(); navigate('/login'); };
  const flipTheme = () => setThemeState(toggleTheme());

  const isCurrentSection = (menu) =>
    menu.items?.some((it) => it.to && (it.to === '/' ? location.pathname === '/' : location.pathname.startsWith(it.to)));

  // ícones da tab bar (mobile) — traço fino, estilo SF Symbols
  const icons = {
    painel: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
        <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
        <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
      </svg>
    ),
    chamados: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v2a2 2 0 0 0 0 5v2a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5v-2a2 2 0 0 0 0-5v-2z" />
        <line x1="12" y1="6" x2="12" y2="8" />
        <line x1="12" y1="11" x2="12" y2="13" />
        <line x1="12" y1="16" x2="12" y2="18" />
      </svg>
    ),
    novo: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <line x1="12" y1="5.5" x2="12" y2="18.5" />
        <line x1="5.5" y1="12" x2="18.5" y2="12" />
      </svg>
    ),
    mensagens: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9.4 9.4 0 0 1-3.2-.6L3 21l1.7-4.1A8 8 0 0 1 3 11.5a8.4 8.4 0 0 1 9-8.4 8.4 8.4 0 0 1 9 8.4z" />
      </svg>
    ),
    menu: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
        <line x1="4" y1="7" x2="20" y2="7" />
        <line x1="4" y1="12" x2="20" y2="12" />
        <line x1="4" y1="17" x2="20" y2="17" />
      </svg>
    ),
  };

  const DropItem = ({ item }) => {
    if (item.sep) return <div className="dd-sep" />;
    if (item.action === 'logout') {
      return <button className="dd-item" onClick={handleLogout}>Sair</button>;
    }
    return (
      <NavLink to={item.to} end={item.end} className="dd-item" onClick={closeAll}>
        {item.label}
        <span className="spacer" />
        {item.badge > 0 && <span className={`nav-badge ${item.soft ? 'soft' : ''}`}>{item.badge}</span>}
      </NavLink>
    );
  };

  return (
    <div className="app-shell">
      <header className="menubar">
        <span className="brand">Help<b>Desk</b></span>

        {/* navegação desktop */}
        {menus.map((m) => m.to ? (
          <div className="menu-wrap desktop" key={m.key}>
            <NavLink to={m.to} end={m.end} className="menu-trigger" onClick={closeAll}>
              {m.label}
              {m.badge > 0 && <span className="nav-badge" style={{ marginLeft: 6 }}>{m.badge}</span>}
            </NavLink>
          </div>
        ) : (
          <div className="menu-wrap desktop" key={m.key}>
            <button
              className={`menu-trigger ${openMenu === m.key ? 'open' : ''} ${isCurrentSection(m) ? 'current' : ''}`}
              onClick={() => setOpenMenu(openMenu === m.key ? null : m.key)}
            >
              {m.label} <span className="caret">▾</span>
              {m.badge > 0 && openMenu !== m.key && <span className="trigger-dot" />}
            </button>
            {openMenu === m.key && (
              <div className="dropdown">
                {m.items.map((it, i) => <DropItem key={it.to || `s${i}`} item={it} />)}
              </div>
            )}
          </div>
        ))}

        {/* notificações — acesso direto */}
        <div className="menu-wrap desktop">
          <NavLink to="/notifications" className="menu-trigger" onClick={closeAll}>
            Notificações
            {unread > 0 && <span className="nav-badge" style={{ marginLeft: 6 }}>{unread}</span>}
          </NavLink>
        </div>

        <div className="spacer" />

        {groups.length > 1 ? (
          <select className="group-select" value={activeGroup.id} onChange={(e) => selectGroup(e.target.value)}>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        ) : (
          <span className="muted small" style={{ whiteSpace: 'nowrap', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {activeGroup.name}
          </span>
        )}

        <button className="theme-btn" onClick={flipTheme} title={theme === 'dark' ? 'Modo claro' : 'Modo escuro'}>
          {theme === 'dark' ? '☀︎' : '☾'}
        </button>

        {/* conta */}
        <div className="menu-wrap">
          <button className="user-chip" onClick={() => setOpenMenu(openMenu === 'conta' ? null : 'conta')}>
            <Avatar name={user.name} size="sm" />
            <span className="u-name">{user.name}</span>
            <span className="caret">▾</span>
          </button>
          {openMenu === 'conta' && (
            <div className="dropdown right">
              <div style={{ padding: '8px 12px 4px' }}>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{user.name}</div>
                <div className="muted small">{user.email || user.login}</div>
                <div style={{ marginTop: 6 }}><RoleBadge role={user.role} /></div>
              </div>
              <div className="dd-sep" />
              {accountItems.map((it, i) => <DropItem key={it.to || it.action || i} item={it} />)}
            </div>
          )}
        </div>
      </header>

      {/* fecha dropdowns ao clicar fora */}
      {openMenu && <div className="menu-overlay" onClick={() => setOpenMenu(null)} />}

      {/* menu mobile — bottom sheet de vidro */}
      {mobileOpen && (
        <>
          <div className="menu-overlay" onClick={closeAll} />
          <div className="mobile-sheet">
            <div className="sheet-handle" />
            <NavLink to="/" end className="dd-item" onClick={closeAll}>Painel</NavLink>
            <NavLink to="/notifications" className="dd-item" onClick={closeAll}>
              Notificações<span className="spacer" />{unread > 0 && <span className="nav-badge">{unread}</span>}
            </NavLink>
            {menus.filter((m) => m.to && m.key !== 'painel').map((m) => (
              <NavLink key={m.key} to={m.to} className="dd-item" onClick={closeAll}>
                {m.label}<span className="spacer" />{m.badge > 0 && <span className="nav-badge">{m.badge}</span>}
              </NavLink>
            ))}
            {menus.filter((m) => m.items).map((m) => (
              <div key={m.key}>
                <div className="msheet-title">{m.label}</div>
                {m.items.map((it, i) => <DropItem key={it.to || `s${i}`} item={it} />)}
              </div>
            ))}
            <div className="msheet-title">Conta</div>
            {accountItems.map((it, i) => <DropItem key={it.to || it.action || i} item={it} />)}
          </div>
        </>
      )}

      <div className="content">{children}</div>

      {/* tab bar inferior — navegação por polegar (mobile) */}
      <nav className="tabbar" aria-label="Navegação principal">
        <NavLink to="/" end className={({ isActive }) => `tab-item ${isActive ? 'active' : ''}`} onClick={closeAll}>
          {icons.painel}<span>Painel</span>
        </NavLink>
        <NavLink to="/tickets" end className={({ isActive }) => `tab-item ${isActive ? 'active' : ''}`} onClick={closeAll}>
          {icons.chamados}<span>Chamados</span>
          {tech && poolCount > 0 && <span className="tab-dot">{poolCount}</span>}
        </NavLink>
        <NavLink to="/tickets/new" className="tab-new" onClick={closeAll} aria-label="Abrir chamado">
          {icons.novo}
        </NavLink>
        <NavLink to="/chat" className={({ isActive }) => `tab-item ${isActive ? 'active' : ''}`} onClick={closeAll}>
          {icons.mensagens}<span>Mensagens</span>
          {chatUnread > 0 && <span className="tab-dot">{chatUnread}</span>}
        </NavLink>
        <button
          className={`tab-item ${mobileOpen ? 'active' : ''}`}
          onClick={() => { setMobileOpen((v) => !v); setOpenMenu(null); }}
          aria-expanded={mobileOpen}
        >
          {icons.menu}<span>Menu</span>
          {(unread + pendingInvites) > 0 && <span className="tab-dot">{unread + pendingInvites}</span>}
        </button>
      </nav>
    </div>
  );
}
