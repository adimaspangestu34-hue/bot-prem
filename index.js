const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');

const nomorBot = '628123456789' // GANTI KE NOMOR KAMU PAKE 62

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('session')

    const sock = makeWASocket({
        logger: pino({ level: 'info' }),
        printQRInTerminal: false, // matiin QR
        auth: state,
        browser: ['Bot WA', 'Chrome', '1.0.0']
    });

    // Minta pairing code kalau belum login
    if (!sock.authState.creds.registered) {
        await new Promise(resolve => setTimeout(resolve, 3000)); // jeda 3 detik
        const code = await sock.requestPairingCode(nomorBot);
        console.log('=============================')
        console.log(' KODE PAIRING KAMU:', code) // MASUKIN INI DI WA
        console.log('=============================')
    }

    sock.ev.on('creds.update', saveCreds)

    // Dengerin pesan masuk
    sock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0];
        if (!msg.message || msg.key.fromMe) return;

        const jid = msg.key.remoteJid;
        const text = msg.message.conversation || msg.message.extendedTextMessage?.text || '';

        if (text.toLowerCase() === '!ping') {
            await sock.sendMessage(jid, { text: 'Pong! 🏓 Bot aktif' });
        }
        if (text.toLowerCase() === '!menu') {
            await sock.sendMessage(jid, { text: `*MENU BOT*
!ping - Cek bot
!menu - Menu ini` });
        }
    });

    // Auto reconnect
    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect } = update;
        if(connection === 'close') {
            const shouldReconnect = (lastDisconnect.error)?.output?.statusCode!== DisconnectReason.loggedOut;
            console.log('Koneksi putus, nyambung lagi...', shouldReconnect);
            if(shouldReconnect) startBot();
        } else if(connection === 'open') {
            console.log('✅ Bot Online!');
        }
    });
}

startBot();
