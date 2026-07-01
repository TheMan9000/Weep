import { supabase } from './supabase';

/**
 * Išsiunčia el. laišką keleiviui lietuvių kalba apie rasta naują kelionės match'ą.
 */
export const sendMatchEmail = async ({ toEmail, passengerName, fromCity, toCity, tripDate, tripTime, tripId }) => {
  const resendApiKey = import.meta.env.VITE_RESEND_API_KEY;
  
  // Jeigu API raktas nekonfigūruotas, simuliuojame išsiuntimą konsolėje (testavimui)
  if (!resendApiKey) {
    console.warn("VITE_RESEND_API_KEY nėra nustatytas aplinkos kintamuosiuose. Simuliuojamas el. laiško siuntimas...");
    console.log(`
      [EL. LAIŠKO SIMULIACIJA]
      Kam: ${toEmail}
      Tema: Rasta nauja kelionė tavo maršrutu! 🚗
      Turinys:
      Sveiki, ${passengerName}! 🎉
      Džiaugiamės pranešdami, kad sistema rado naują kelionę, atitinkančią jūsų aktyvų ieškomą maršrutą:
      📍 Išvykimas: ${fromCity}
      🏁 Atvykimas: ${toCity}
      📅 Data: ${tripDate}
      ⏰ Laikas: ${tripTime}
      
      Peržiūrėti ir rezervuoti vietą galite čia: ${window.location.origin}/trip/${tripId}
      
      Ačiū, kad naudojatės Weep!
    `);
    return true;
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${resendApiKey}`
      },
      body: JSON.stringify({
        from: 'Weep Carpooling <noreply@resend.dev>', // Pakeiskite į savo patvirtintą domeną, kai būsite ready
        to: [toEmail],
        subject: 'Rasta nauja kelionė tavo maršrutu! 🚗',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #e5e7eb; border-radius: 20px; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
            <div style="text-align: center; margin-bottom: 20px;">
               <span style="font-size: 40px;">🚗</span>
            </div>
            <h2 style="color: #1C1C1C; margin-bottom: 20px; text-align: center;">Sveiki, ${passengerName}! 🎉</h2>
            <p style="font-size: 16px; color: #4b5563; line-height: 1.6; text-align: center;">
              Džiaugiamės galėdami pranešti, kad mūsų sistema rado naują kelionę, atitinkančią jūsų aktyvų ieškomą maršrutą!
            </p>
            <div style="background-color: #f9fafb; padding: 20px; border-radius: 16px; margin: 25px 0; border: 1px solid #f3f4f6;">
              <p style="margin: 8px 0; font-size: 15px; color: #374151;"><strong>📍 Išvykimas:</strong> ${fromCity}</p>
              <p style="margin: 8px 0; font-size: 15px; color: #374151;"><strong>🏁 Atvykimas:</strong> ${toCity}</p>
              <p style="margin: 8px 0; font-size: 15px; color: #374151;"><strong>📅 Data:</strong> ${tripDate}</p>
              <p style="margin: 8px 0; font-size: 15px; color: #374151;"><strong>⏰ Laikas:</strong> ${tripTime}</p>
            </div>
            <p style="font-size: 15px; color: #4b5563; margin-bottom: 30px; text-align: center; line-height: 1.5;">
              Spustelkite žemiau esantį mygtuką, norėdami peržiūrėti kelionės detales ir rezervuoti laisvą vietą:
            </p>
            <div style="text-align: center; margin-bottom: 30px;">
               <a href="${window.location.origin}/trip/${tripId}" style="display: inline-block; background-color: #FFD43B; color: #1C1C1C; padding: 14px 28px; border-radius: 9999px; text-decoration: none; font-weight: bold; font-size: 16px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); border: 1px solid #e5e7eb;">Peržiūrėti kelionę</a>
            </div>
            <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 30px 0;" />
            <p style="font-size: 11px; color: #9ca3af; text-align: center; line-height: 1.4;">Šį pranešimą gavote, nes jūsų paskyroje įjungtas el. pašto pranešimų siuntimas apie kelionių atitikmenis.</p>
          </div>
        `
      })
    });

    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.message || 'Nepavyko išsiųsti el. laiško');
    }
    return true;
  } catch (err) {
    console.error("Resend siuntimo klaida:", err);
    return false;
  }
};