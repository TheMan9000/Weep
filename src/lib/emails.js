import { supabase } from './supabase';

/**
 * Išsiunčia el. laišką keleiviui lietuvių kalba apie rasta naują kelionės match'ą.
 */
export const sendMatchEmail = async ({ toEmail, passengerName, fromCity, toCity, tripDate, tripTime, tripId }) => {
  const resendApiKey = import.meta.env.VITE_RESEND_API_KEY;
  
  if (!resendApiKey) {
    console.warn("VITE_RESEND_API_KEY nėra nustatytas. Simuliuojamas el. laiško siuntimas...");
    console.log(`
      [EL. LAIŠKO SIMULIACIJA KELEIVIUI]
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
        from: 'Weep Carpooling <noreply@resend.dev>',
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
            <div style="text-align: center; margin-bottom: 30px;">
               <a href="${window.location.origin}/trip/${tripId}" style="display: inline-block; background-color: #FFD43B; color: #1C1C1C; padding: 14px 28px; border-radius: 9999px; text-decoration: none; font-weight: bold; font-size: 16px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); border: 1px solid #e5e7eb;">Peržiūrėti kelionę</a>
            </div>
          </div>
        `
      })
    });
    return response.ok;
  } catch (err) {
    console.error(err);
    return false;
  }
};

/**
 * Išsiunčia el. laišką vairuotojui lietuvių kalba apie sėkmingai įvykusį automatinį keleivio priėmimą (Šaka A).
 */
export const sendDriverAutoAcceptEmail = async ({ toEmail, driverName, passengerName, fromCity, toCity, tripDate, seatsBooked, tripId }) => {
  const resendApiKey = import.meta.env.VITE_RESEND_API_KEY;
  
  if (!resendApiKey) {
    console.warn("VITE_RESEND_API_KEY nėra nustatytas. Simuliuojamas el. laiško siuntimas vairuotojui...");
    console.log(`
      [EL. LAIŠKO SIMULIACIJA VAIRUOTOJUI - AUTO ACCEPT]
      Kam: ${toEmail}
      Tema: Keleivis priimtas automatiškai! 🚗
      Turinys:
      Sveiki, ${driverName}! 🎉
      Keleivis (${passengerName}) buvo sėkmingai ir automatiškai priimtas į jūsų kelionę ${fromCity} -> ${toCity} (${tripDate}).
      Rezervuota vietų: ${seatsBooked} vt.
      
      Valdyti kelionę galite čia: ${window.location.origin}/rides/${tripId}/manage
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
        from: 'Weep Carpooling <noreply@resend.dev>',
        to: [toEmail],
        subject: 'Keleivis priimtas automatiškai! 🚗',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #e5e7eb; border-radius: 20px; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
            <div style="text-align: center; margin-bottom: 20px;">
               <span style="font-size: 40px;">✅</span>
            </div>
            <h2 style="color: #1C1C1C; margin-bottom: 20px; text-align: center;">Sveiki, ${driverName}! 🎉</h2>
            <p style="font-size: 16px; color: #4b5563; line-height: 1.6; text-align: center;">
              Kadangi jūsų kelionėje buvo įjungtas <strong>automatinis priėmimas</strong>, keleivis buvo sėkmingai pridėtas prie jūsų ekipažo!
            </p>
            <div style="background-color: #f9fafb; padding: 20px; border-radius: 16px; margin: 25px 0; border: 1px solid #f3f4f6;">
              <p style="margin: 8px 0; font-size: 15px; color: #374151;"><strong>📍 Keleivio maršrutas:</strong> ${fromCity} -> ${toCity}</p>
              <p style="margin: 8px 0; font-size: 15px; color: #374151;"><strong>📅 Kelionės data:</strong> ${tripDate}</p>
              <p style="margin: 8px 0; font-size: 15px; color: #374151;"><strong>👥 Užregistruota vietų:</strong> ${seatsBooked} vt.</p>
            </div>
            <p style="font-size: 15px; color: #4b5563; margin-bottom: 30px; text-align: center;">
              Keleivio kontaktus bei pokalbio langą rasite jūsų kelionės valdymo skydelyje:
            </p>
            <div style="text-align: center; margin-bottom: 30px;">
               <a href="${window.location.origin}/rides/${tripId}/manage" style="display: inline-block; background-color: #FFD43B; color: #1C1C1C; padding: 14px 28px; border-radius: 9999px; text-decoration: none; font-weight: bold; font-size: 16px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); border: 1px solid #e5e7eb;">Valdyti kelionę</a>
            </div>
          </div>
        `
      })
    });
    return response.ok;
  } catch (err) {
    console.error(err);
    return false;
  }
};

/**
 * Išsiunčia el. laišką vairuotojui lietuvių kalba apie naują atsiradusį atitikmenį (Šaka B - Rankinis patvirtinimas).
 */
export const sendDriverManualMatchEmail = async ({ toEmail, driverName, passengerName, fromCity, toCity, tripDate, tripTime, tripId }) => {
  const resendApiKey = import.meta.env.VITE_RESEND_API_KEY;
  
  if (!resendApiKey) {
    console.warn("VITE_RESEND_API_KEY nėra nustatytas. Simuliuojamas el. laiško siuntimas vairuotojui...");
    console.log(`
      [EL. LAIŠKO SIMULIACIJA VAIRUOTOJUI - MANUAL MATCH]
      Kam: ${toEmail}
      Tema: Naujas keleivis jūsų siūlomam maršrutui! 🙋‍♂️
      Turinys:
      Sveiki, ${driverName}! 🙋‍♂️
      Mūsų sistema rado keleivį, ieškantį kelionės jūsų siūlomu maršrutu ${fromCity} -> ${toCity} (${tripDate}).
      Kadangi automatinis priėmimas išjungtas, peržiūrėkite detales ir patvirtinkite užklausą valdymo lange.
      
      Valdyti kelionę galite čia: ${window.location.origin}/rides/${tripId}/manage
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
        from: 'Weep Carpooling <noreply@resend.dev>',
        to: [toEmail],
        subject: 'Naujas keleivis jūsų siūlomam maršrutui! 🙋‍♂️',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #e5e7eb; border-radius: 20px; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
            <div style="text-align: center; margin-bottom: 20px;">
               <span style="font-size: 40px;">🙋‍♂️</span>
            </div>
            <h2 style="color: #1C1C1C; margin-bottom: 20px; text-align: center;">Sveiki, ${driverName}! 🙋‍♂️</h2>
            <p style="font-size: 16px; color: #4b5563; line-height: 1.6; text-align: center;">
              Mūsų sistema rado keleivį, ieškantį kelionės jūsų siūlomu maršrutu!
            </p>
            <div style="background-color: #f9fafb; padding: 20px; border-radius: 16px; margin: 25px 0; border: 1px solid #f3f4f6;">
              <p style="margin: 8px 0; font-size: 15px; color: #374151;"><strong>📍 Keleivio ieškomas maršrutas:</strong> ${fromCity} -> ${toCity}</p>
              <p style="margin: 8px 0; font-size: 15px; color: #374151;"><strong>📅 Kelionės data:</strong> ${tripDate}</p>
              <p style="margin: 8px 0; font-size: 15px; color: #374151;"><strong>⏰ Kelionės laikas:</strong> ${tripTime}</p>
            </div>
            <p style="font-size: 15px; color: #4b5563; margin-bottom: 30px; text-align: center; line-height: 1.5;">
              Kadangi šiai kelionei automatinis priėmimas išjungtas, peržiūrėti keleivio duomenis bei patvirtinti arba atmesti jo užklausą galite savo kelionės valdymo skydelyje:
            </p>
            <div style="text-align: center; margin-bottom: 30px;">
               <a href="${window.location.origin}/rides/${tripId}/manage" style="display: inline-block; background-color: #FFD43B; color: #1C1C1C; padding: 14px 28px; border-radius: 9999px; text-decoration: none; font-weight: bold; font-size: 16px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); border: 1px solid #e5e7eb;">Peržiūrėti užklausą</a>
            </div>
          </div>
        `
      })
    });
    return response.ok;
  } catch (err) {
    console.error(err);
    return false;
  }
};