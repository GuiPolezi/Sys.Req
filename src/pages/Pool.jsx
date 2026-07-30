import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  unassignedTickets, ticketsAwaitingTriage, ticketsAwaitingValidation,
  assignTicket, canAssignTickets, eligibleAssignees,
} from '../lib/domain';
import { db } from '../lib/store';
import { UrgencyBadge, Empty, timeAgo } from '../components/ui';

const byUrgency = (a, b) => {
  const order = { alta: 0, media: 1, baixa: 2 };
  return order[a.urgency] - order[b.urgency] || b.createdAt.localeCompare(a.createdAt);
};

// RCS06 + fluxo padrão v0.0.6 — fila de chamados:
//  1) Em triagem (só suporte): aguardando a análise inicial
//  2) Sem atribuição: já triados, aguardando responsável
export default function Pool() {
  const { user, activeGroup, refresh } = useAuth();
  const navigate = useNavigate();
  const isSuporte = user.role === 'suporte';

  const triage = isSuporte ? ticketsAwaitingTriage(activeGroup.id).sort(byUrgency) : [];
  const validation = isSuporte ? ticketsAwaitingValidation(activeGroup.id).sort(byUrgency) : [];
  const tickets = unassignedTickets(activeGroup.id).sort(byUrgency);

  const take = (e, id) => {
    e.stopPropagation();
    try {
      assignTicket(id, user.id, user);
      refresh();
      navigate(`/tickets/${id}`);
    } catch (err) { alert(err.message); }
  };

  // gerente/suporte escolhe a quem atribuir, direto na fila (v0.0.5)
  const mayAssign = canAssignTickets(activeGroup, user);
  const assignTo = (e, id) => {
    e.stopPropagation();
    if (!e.target.value) return;
    try {
      assignTicket(id, e.target.value, user);
      refresh();
    } catch (err) { alert(err.message); }
  };

  const urgent = tickets.filter((t) => t.urgency === 'alta').length;
  const alerted = tickets.filter((t) => t.urgentAlert).length;

  const TicketMeta = ({ t }) => {
    const cat = t.categoryId ? db.byId('categories', t.categoryId) : null;
    const author = db.byId('users', t.createdBy);
    return (
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="t-title">
          {t.urgentAlert && <span title="Alerta de urgência">🚨 </span>}
          {t.title}
        </div>
        <div className="t-meta">
          #{t.number || t.id.slice(-4)} · {cat ? `${cat.name} · ` : ''}{t.type} · por {author?.name} · {timeAgo(t.createdAt)}
          {t.cidade && ` · 📍 ${t.cidade}`}
        </div>
      </div>
    );
  };

  return (
    <div>
      <div className="page-head">
        <h1>📥 Fila de chamados</h1>
        <p className="muted">
          {isSuporte
            ? 'Triagem primeiro; depois, os chamados triados aguardando responsável.'
            : 'Chamados triados sem responsável. Assuma o que for da sua área.'}
        </p>
      </div>

      <div className="stats mb">
        {isSuporte && (
          <div className="stat"><div className="n" style={{ color: '#0F9BD7' }}>{triage.length}</div><div className="l">Em triagem</div></div>
        )}
        {isSuporte && (
          <div className="stat"><div className="n" style={{ color: '#7A74C9' }}>{validation.length}</div><div className="l">Aguardando validação</div></div>
        )}
        <div className="stat"><div className="n">{tickets.length}</div><div className="l">Aguardando responsável</div></div>
        <div className="stat"><div className="n" style={{ color: '#E06A4E' }}>{urgent}</div><div className="l">Urgência alta</div></div>
        <div className="stat"><div className="n" style={{ color: '#E06A4E' }}>{alerted}</div><div className="l">Com alerta 🚨</div></div>
      </div>

      {/* fila de triagem — exclusiva do suporte (v0.0.6) */}
      {isSuporte && (
        <>
          <h2 style={{ margin: '0 0 10px' }}>🧭 Aguardando triagem</h2>
          <div className="card mb">
            {triage.length === 0 ? (
              <Empty>Nenhum chamado aguardando triagem. 🎉</Empty>
            ) : (
              triage.map((t) => (
                <div key={t.id} className="ticket-row" onClick={() => navigate(`/tickets/${t.id}`)}>
                  <TicketMeta t={t} />
                  <UrgencyBadge urgency={t.urgency} />
                  <button className="btn-primary btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/tickets/${t.id}`); }}>
                    Fazer triagem
                  </button>
                </div>
              ))
            )}
          </div>
          {/* fila de validação — chamados finalizados por dev (v0.0.6) */}
          <h2 style={{ margin: '0 0 10px' }}>🔎 Aguardando validação</h2>
          <div className="card mb">
            {validation.length === 0 ? (
              <Empty>Nenhum chamado aguardando validação. 🎉</Empty>
            ) : (
              validation.map((t) => {
                const dev = t.assignedTo ? db.byId('users', t.assignedTo) : null;
                return (
                  <div key={t.id} className="ticket-row" onClick={() => navigate(`/tickets/${t.id}`)}>
                    <TicketMeta t={t} />
                    {dev && <span className="chip">dev: {dev.name}</span>}
                    {(t.rejections || 0) > 0 && <span className="chip">⚠️ {t.rejections} rejeição(ões)</span>}
                    <UrgencyBadge urgency={t.urgency} />
                    <button className="btn-primary btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/tickets/${t.id}`); }}>
                      Validar
                    </button>
                  </div>
                );
              })
            )}
          </div>
          <h2 style={{ margin: '0 0 10px' }}>📥 Sem atribuição</h2>
        </>
      )}

      <div className="card">
        {tickets.length === 0 ? (
          <Empty>Nenhum chamado sem responsável. 🎉</Empty>
        ) : (
          tickets.map((t) => {
            // só quem pode assumir este chamado: suportes + devs da categoria
            const options = eligibleAssignees(activeGroup, t);
            return (
              <div key={t.id} className="ticket-row" onClick={() => navigate(`/tickets/${t.id}`)}>
                <TicketMeta t={t} />
                <UrgencyBadge urgency={t.urgency} />
                {mayAssign && (
                  <select defaultValue="" onClick={(e) => e.stopPropagation()} onChange={(e) => assignTo(e, t.id)}
                    style={{ width: 'auto', maxWidth: 150 }} title="Atribuir para">
                    <option value="" disabled>Atribuir a…</option>
                    {options.map((m) => <option key={m.userId} value={m.userId}>{m.user.name}</option>)}
                  </select>
                )}
                <button className="btn-primary btn-sm" onClick={(e) => take(e, t.id)}>Pegar</button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
