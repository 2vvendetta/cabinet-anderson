exports.handler = async function (event) {
  // Autoriser uniquement les POST
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  // CORS headers — autoriser docteuranderson.netlify.app
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json',
  };

  let body;
  try {
    body = JSON.parse(event.body);
  } catch {
    return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid JSON' }) };
  }

  const { phone, message, token, phoneId } = body;

  if (!phone || !message || !token || !phoneId) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'Paramètres manquants : phone, message, token, phoneId requis.' }),
    };
  }

  const clean = String(phone).replace(/[^0-9]/g, '');
  if (!clean || clean.length < 9) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: 'Numéro invalide' }) };
  }

  try {
    const res = await fetch(`https://graph.facebook.com/v20.0/${phoneId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: clean,
        type: 'text',
        text: { body: message },
      }),
    });

    const data = await res.json();

    if (data.messages && data.messages[0]) {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ success: true, messageId: data.messages[0].id }),
      };
    } else {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ success: false, error: data.error || data }),
      };
    }
  } catch (err) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ success: false, error: err.message }),
    };
  }
};
