const D = {
  en: {
    nav_home: 'Overview', nav_dashboard: 'Assignments', nav_calendar: 'Calendar', nav_notifications: 'Alerts',
    welcome: 'Stay ahead of every deadline',
    hero_sub: 'Organize coursework, visualize your schedule, and catch due dates before they slip.',
    cta_dashboard: 'Open Assignments', cta_calendar: 'View Calendar',
    step1_t: 'Track assignments', step1_d: 'Create tasks by course and due date, and check off progress in one click.',
    step2_t: 'Plan on calendar', step2_d: 'See deadlines alongside lectures and study blocks in one monthly view.',
    step3_t: 'Smart alerts', step3_d: 'Surface overdue work and the next 7 days of deadlines automatically.',
    stat_active: 'Active', stat_done: 'Completed', stat_soon: 'Due in 7d', stat_overdue: 'Overdue',
    ass_dashboard: 'Assignments', add_new_ass: 'New Assignment', edit_ass: 'Edit Assignment',
    ass_title: 'Title', course: 'Course', task_type: 'Type', task_detail: 'Notes (optional)', due_date: 'Due date',
    completed: 'Done', search_ph: 'Search assignments…', filter_all: 'All', filter_active: 'Active',
    filter_done: 'Done', filter_overdue: 'Overdue', empty_ass: 'No assignments found',
    calendar_view: 'Calendar', add_event: 'Add Event', edit_event: 'Edit Event', delete_event: 'Delete',
    event_title: 'Event title', start_time: 'Start', end_time: 'End', today: 'Today', agenda: 'Selected Day',
    no_day_items: 'Nothing scheduled.', legend_ass: 'Assignment', legend_evt: 'Event',
    notif_center: 'Notifications', upcoming_ass: 'Due in Next 7 Days', no_upcoming_ass: 'No upcoming assignments.',
    upcoming_events: 'Upcoming Events (7 Days)', no_upcoming_events: 'No upcoming events.',
    overd_incomp_ass: 'Overdue & Incomplete', no_overd_incomp_ass: 'All caught up — no overdue tasks.',
    add: 'Add', save: 'Save', update: 'Update', cancel: 'Cancel', del: 'Delete', mark_done: 'Done',
    saved: 'Saved', deleted: 'Deleted', err: 'Action failed', fill_req: 'Fill all required fields',
    bad_time: 'End time must be after start time',
    sign_in: 'Sign in', sign_up: 'Create account', sign_out: 'Sign out', try_demo: 'Try Instant Demo',
    email: 'Email', password: 'Password', name: 'Name', auth_sub: 'Sync coursework across devices with your personal workspace.',
    switch_up: 'New here? Create account', switch_in: 'Already have an account? Sign in',
  },
  fr: {
    nav_home: 'Aperçu', nav_dashboard: 'Devoirs', nav_calendar: 'Calendrier', nav_notifications: 'Alertes',
    welcome: 'Gardez une avance sur chaque échéance',
    hero_sub: 'Organisez vos cours, planifiez votre agenda et anticipez chaque remise.',
    cta_dashboard: 'Voir les devoirs', cta_calendar: 'Calendrier',
    step1_t: 'Suivre les devoirs', step1_d: 'Ajoutez vos travaux par cours et cochez votre avancement en un clic.',
    step2_t: 'Planifier au calendrier', step2_d: 'Visualisez vos échéances et séances d’étude dans une vue mensuelle.',
    step3_t: 'Alertes intelligentes', step3_d: 'Repérez les retards et les 7 prochains jours automatiquement.',
    stat_active: 'En cours', stat_done: 'Terminés', stat_soon: 'Sous 7 j', stat_overdue: 'En retard',
    ass_dashboard: 'Devoirs', add_new_ass: 'Nouveau devoir', edit_ass: 'Modifier',
    ass_title: 'Titre', course: 'Cours', task_type: 'Type', task_detail: 'Notes (facultatif)', due_date: 'Échéance',
    completed: 'Fait', search_ph: 'Rechercher un devoir…', filter_all: 'Tous', filter_active: 'En cours',
    filter_done: 'Faits', filter_overdue: 'En retard', empty_ass: 'Aucun devoir trouvé',
    calendar_view: 'Calendrier', add_event: 'Ajouter un événement', edit_event: 'Modifier l’événement', delete_event: 'Supprimer',
    event_title: 'Titre', start_time: 'Début', end_time: 'Fin', today: 'Aujourd’hui', agenda: 'Jour sélectionné',
    no_day_items: 'Rien de prévu.', legend_ass: 'Devoir', legend_evt: 'Événement',
    notif_center: 'Notifications', upcoming_ass: 'Échéances sous 7 jours', no_upcoming_ass: 'Aucun devoir à venir.',
    upcoming_events: 'Événements (7 jours)', no_upcoming_events: 'Aucun événement à venir.',
    overd_incomp_ass: 'Devoirs en retard', no_overd_incomp_ass: 'Aucun devoir en retard.',
    add: 'Ajouter', save: 'Enregistrer', update: 'Mettre à jour', cancel: 'Annuler', del: 'Supprimer', mark_done: 'Fait',
    saved: 'Enregistré', deleted: 'Supprimé', err: 'Erreur réseau', fill_req: 'Remplissez les champs requis',
    bad_time: 'L’heure de fin doit suivre le début',
    sign_in: 'Connexion', sign_up: 'Créer un compte', sign_out: 'Déconnexion', try_demo: 'Essayer la démo',
    email: 'E-mail', password: 'Mot de passe', name: 'Nom', auth_sub: 'Synchronisez vos devoirs et votre calendrier personnel.',
    switch_up: 'Nouveau ? Créer un compte', switch_in: 'Déjà un compte ? Se connecter',
  },
};

export const t = (loc, k) => D[loc]?.[k] ?? D.en[k] ?? k;
export const dateKey = (d) => {
  if (!d) return '';
  if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  const dt = new Date(d);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
};
