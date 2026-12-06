// Supabase Edge Function : envoie les emails en attente dans la table outbox, via l'API de Brevo.
// Déclenchée par un Database Webhook sur l'insertion dans outbox (voir le README).
// Secrets à définir : BREVO_API_KEY, SENDER_EMAIL (adresse validée chez Brevo), SITE_URL.
import { createClient } from 'jsr:@supabase/supabase-js@2';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const SITE = (Deno.env.get('SITE_URL') ?? '').replace(/\/$/, '');
const SENDER = Deno.env.get('SENDER_EMAIL')!;

const esc = (t: unknown) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const km = (d: number) => (Number(d) === 42.195 ? 'marathon' : Number(d) === 21.1 ? 'semi' : String(d).replace('.', ',') + ' km');
const euros = (p: number) => Number(p).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
const space = `<p><a href="${SITE}/compte.html">Ouvrir mon espace Flash Dossard</a></p>`;
const noDocs = '<p>Rappel : ne transmets jamais ta pièce d’identité, ton QR code de retrait ni ton PPS. Le transfert se fait uniquement par l’outil officiel de la course.</p>';

type Mail = { subject: string; html: string };
function render(template: string, d: Record<string, any>): Mail {
  switch (template) {
    case 'proposition':
      return {
        subject: `Un dossard pour toi : ${d.race}, ${km(d.distance)}`,
        html: `<p>Bonne nouvelle : un dossard ${esc(km(d.distance))} pour ${esc(d.race)} est disponible ${Number(d.price) > 0 ? 'à ' + esc(euros(d.price)) : 'au tarif de l’organisateur'}.</p>
<p>Tu es le premier de la file. <strong>Tu as 24 h pour accepter</strong>, sinon il passe au suivant et tu perds ta place.</p>${space}`,
      };
    case 'accord_vendeur':
    case 'accord_acheteur': {
      const seller = template === 'accord_vendeur';
      const pay = d.organizer_collects
        ? '<p>L’organisateur encaisse lui-même l’acheteur et rembourse le vendeur : aucun argent ne passe entre vous.</p>'
        : `<p>Paiement de ${esc(euros(d.price))} entre vous, hors du site, par virement ou Lydia, <strong>seulement après</strong> que l’acheteur a reçu de l’organisateur la confirmation à son nom.</p>`;
      const deadline = d.deadline ? `<p>Date limite de transfert : ${esc(new Date(d.deadline).toLocaleDateString('fr-FR'))}.</p>` : '';
      return {
        subject: `Accord conclu : ${d.race}, ${km(d.distance)}`,
        html: `<p>${seller ? 'Ton dossard a trouvé preneur' : 'Le dossard est à toi'} (${esc(d.race)}, ${esc(km(d.distance))}).</p>
<p>${seller ? 'Email de l’acheteur' : 'Email du vendeur'} : <strong>${esc(d.other_email)}</strong></p>
<p>${seller ? 'À toi de lancer le transfert' : 'Le vendeur lance le transfert'} : ${esc(d.procedure)} <a href="${esc(d.url)}">Site officiel</a></p>
${deadline}${pay}${noDocs}${seller ? '' : '<p>Quand l’inscription est à ton nom, confirme-le dans ton espace pour clore l’échange.</p>'}${space}`,
      };
    }
    case 'proposition_expiree':
      return { subject: 'Proposition expirée', html: `<p>Tu n’as pas répondu dans les 24 h : le dossard est passé au suivant et tu as quitté la file. Tu peux t’y réinscrire depuis la fiche de la course.</p>${space}` };
    case 'echange_termine':
      return { subject: 'Échange terminé', html: `<p>L’acheteur a confirmé que l’inscription est à son nom. L’échange est clos, merci.</p>${space}` };
    default:
      throw new Error('Modèle inconnu : ' + template);
  }
}

Deno.serve(async () => {
  const { data: rows, error } = await db.from('outbox').select('*').is('sent_at', null).is('error', null).order('id').limit(50);
  if (error) return new Response(error.message, { status: 500 });
  let sent = 0;
  for (const row of rows ?? []) {
    try {
      const mail = render(row.template, row.data);
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': Deno.env.get('BREVO_API_KEY')!, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ sender: { name: 'Flash Dossard', email: SENDER }, to: [{ email: row.to_email }], subject: mail.subject, htmlContent: mail.html }),
      });
      if (!res.ok) throw new Error('Brevo ' + res.status + ' ' + (await res.text()));
      await db.from('outbox').update({ sent_at: new Date().toISOString() }).eq('id', row.id);
      sent++;
    } catch (e) {
      await db.from('outbox').update({ error: String(e).slice(0, 500) }).eq('id', row.id);
    }
  }
  return new Response(JSON.stringify({ sent }), { headers: { 'content-type': 'application/json' } });
});
