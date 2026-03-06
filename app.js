const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Memisahkan file frontend ke folder 'public'
app.use(express.static('public'));

// Menyimpan daftar user yang sedang online { socketId: 'Username' }
const onlineUsers = {};

io.on('connection', (socket) => {
    console.log(`[Koneksi] User terhubung: ${socket.id}`);

    // 1. Proses Login Sederhana
    socket.on('login', (username) => {
        onlineUsers[socket.id] = username;
        // Kirim update daftar user ke SEMUA orang
        io.emit('update_users', onlineUsers);
        console.log(`[Login] ${username} masuk.`);
    });

    // 2. Bergabung ke Grup (Room)
    socket.on('joinRoom', (roomName) => {
        socket.join(roomName);
        console.log(`[Join Grup] ${onlineUsers[socket.id]} bergabung ke: ${roomName}`);
        
        // Beri notifikasi ke user yang bersangkutan
        socket.emit('system_message', { 
            room: roomName, 
            msg: `Anda berhasil bergabung ke grup: ${roomName}` 
        });
    });

    // 3. Menangani Pesan (Grup & 1-on-1)
    socket.on('chatMessage', (data) => {
        const pengirim = onlineUsers[socket.id];

        if (data.type === 'group') {
            // Kirim ke semua orang di dalam room TERMASUK pengirim
            io.to(data.target).emit('message', {
                type: 'group',
                target: data.target, // Nama grup
                pengirimId: socket.id,
                pengirimNama: pengirim,
                msg: data.msg
            });
        } else if (data.type === 'private') {
            // Kirim ke spesifik socket.id tujuan
            socket.to(data.target).emit('message', {
                type: 'private',
                target: socket.id, // ID pengirim agar penerima bisa balas
                pengirimId: socket.id,
                pengirimNama: pengirim,
                msg: data.msg
            });
        }
    });

    // 4. Menangani User Disconnect
    socket.on('disconnect', () => {
        if (onlineUsers[socket.id]) {
            console.log(`[Disconnect] ${onlineUsers[socket.id]} keluar.`);
            delete onlineUsers[socket.id];
            // Update daftar user ke semua orang
            io.emit('update_users', onlineUsers);
        }
    });
});

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`Server Node.js berjalan di http://localhost:${PORT}`);
});