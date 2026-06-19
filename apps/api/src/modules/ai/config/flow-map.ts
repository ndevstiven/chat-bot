export const FLOW_MAP: Record<string, { path: string; title: string; category: string }> = {
  // Payments
  pse_pending:            { path: "payments/pse-pending",            title: "Recarga Pendiente",           category: "payments" },
  recharge_history:       { path: "payments/recharge-history",       title: "Historial de Recargas",       category: "payments" },
  recharge_not_reflected: { path: "payments/recharge-not-reflected", title: "Recarga no Reflejada",        category: "payments" },

  // Betting
  restricted_number:      { path: "betting/restricted-number",       title: "Numero Restringido",          category: "betting"  },
  rejected_bet:           { path: "betting/rejected-bet",            title: "Apuesta Rechazada",           category: "betting"  },
  bet_not_found:          { path: "betting/bet-not-found",           title: "Apuesta no Encontrada",       category: "betting"  },
  invalid_ticket:         { path: "betting/invalid-ticket",          title: "Ticket Invalido",             category: "betting"  },
  ticket_validation:      { path: "betting/ticket-validation",       title: "Validacion de Ticket",        category: "betting"  },

  // Prizes
  prize_validation:       { path: "prizes/prize-validation",         title: "Consulta de Premio (Flujo 2)", category: "prizes"   },
  prize_not_paid:         { path: "prizes/prize-not-paid",           title: "Premio no Pagado (Flujo 3)",  category: "prizes"   },
  prize_expired:          { path: "prizes/prize-expired",            title: "Premio Expirado",             category: "prizes"   },
  prize_history:          { path: "prizes/prize-history",            title: "Historial de Premios",        category: "prizes"   },

  // Account
  account_blocked:        { path: "account/account-blocked",         title: "Cuenta Bloqueada (Flujo 1B)", category: "account"  },
  identity_validation:    { path: "account/identity-validation",     title: "Validacion de Identidad (Flujo 1)", category: "account" },
  login_problem:          { path: "account/login-problem",           title: "Problema de Inicio de Sesion", category: "account" },
  phone_change:           { path: "account/phone-change",            title: "Cambio de Telefono",          category: "account"  },

  // Cancellations (Flujo 5)
  cancellation_request:   { path: "cancellations/cancellation-request", title: "Solicitud de Anulacion (Flujo 5)", category: "cancellations" },

  // Point of Sale (Flujo 4)
  pos_support:            { path: "pos/pos-support",                 title: "Soporte Punto de Venta (Flujo 4)", category: "pos"  },

  // Support
  create_ticket:          { path: "support/create-ticket",           title: "Crear Ticket",                category: "support"  },
  human_handoff:          { path: "support/human-handoff",           title: "Atencion Humana (Flujo 6)",   category: "support"  },
  restore_password:       { path: "support/restore-password",        title: "Recuperar Contrasena",        category: "support"  },
  general_routing:        { path: "support/general-routing",         title: "Enrutamiento General (Flujo 0)", category: "support" },
};
