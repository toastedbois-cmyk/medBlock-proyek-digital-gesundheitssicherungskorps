// 1. KRIPTOGRAFI
async function sha256(message) {
    const msgBuffer = new TextEncoder().encode(message);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// 2. SIMULASI IPFS
function generateIPFSHash(fileName) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let hash = 'Qm';
    for (let i = 0; i < 44; i++) hash += chars.charAt(Math.floor(Math.random() * chars.length));
    return hash;
}

// 3. ARSITEKTUR BLOK (Diperkuat dengan Proof of Work)
class Block {
    constructor(timestamp, data, previousHash = '') {
        this.timestamp = timestamp;
        this.data = data;
        this.previousHash = previousHash;
        this.nonce = 0; // PENAMBAHAN: Nonce untuk Proof of Work
        this.hash = '';
    }
    
    async calculateHash() {
        return await sha256(this.previousHash + this.timestamp + JSON.stringify(this.data) + this.nonce);
    }

    // SIMULASI MINING
    async mineBlock(difficulty) {
        let currentHash = await this.calculateHash();
        const target = Array(difficulty + 1).join("0");
        
        while (currentHash.substring(0, difficulty) !== target) {
            this.nonce++;
            currentHash = await this.calculateHash();
        }
        this.hash = currentHash;
        console.log("Blok berhasil ditambang: " + this.hash);
    }
}

class Blockchain {
    constructor() { 
        this.chain = []; 
        this.difficulty = 3; // Tingkat kesulitan mining
    }

    getLatestBlock() { return this.chain[this.chain.length - 1]; }

    saveToStorage() { localStorage.setItem('medblock_data', JSON.stringify(this.chain)); }

    async initialize() {
        let savedChain = localStorage.getItem('medblock_data');
        let consensusNetwork = localStorage.getItem('medblock_network_nodes');

        if (savedChain) {
            try { this.chain = JSON.parse(savedChain); } 
            catch (error) { this.chain = []; }

            // SELF-HEALING PROTOCOL
            if (!(await this.isChainValid())) {
                alert("⚠️ PERINGATAN KRITIS: Manipulasi data terdeteksi pada Node Lokal!\n\nJaringan memblokir perubahan ini karena Hash/Nonce tidak valid. Memulihkan data dari konsensus jaringan...");
                if (consensusNetwork) {
                    this.chain = JSON.parse(consensusNetwork);
                    this.saveToStorage();
                }
            }
        } else {
            let genesisBlock = new Block(new Date().toISOString(), { info: "Genesis Block MedBlock" }, "0");
            genesisBlock.hash = await genesisBlock.calculateHash();
            this.chain.push(genesisBlock);
            this.saveToStorage();
        }
    }

    async addBlock(newBlock) {
        newBlock.previousHash = this.getLatestBlock().hash;
        await newBlock.mineBlock(this.difficulty); 
        this.chain.push(newBlock);

        this.saveToStorage();
        localStorage.setItem('medblock_network_nodes', JSON.stringify(this.chain));
    }

    async isChainValid() {
        for (let i = 1; i < this.chain.length; i++) {
            const currentBlock = this.chain[i];
            const previousBlock = this.chain[i - 1];
            const recalculatedHash = await sha256(currentBlock.previousHash + currentBlock.timestamp + JSON.stringify(currentBlock.data) + currentBlock.nonce);
            if (currentBlock.hash !== recalculatedHash) return false;
            if (currentBlock.previousHash !== previousBlock.hash) return false;
        }
        return true;
    }
}

// 4. INTEGRASI DOM
const medBlock = new Blockchain();
const activeUser = localStorage.getItem('medblock_active_user');

document.addEventListener('DOMContentLoaded', async () => {
    await medBlock.initialize();
    if (document.getElementById('formRekamMedis')) { initDokterUI(); }
    else if (document.getElementById('riwayat-container')) { initPasienUI(); }
});

function initDokterUI() {
    const emailDisplay = document.getElementById('user-email-display');
    if (emailDisplay) emailDisplay.innerText = `ID Dokter: ${activeUser}`;

    const tipeSelect = document.getElementById('tipeKonsultasi');
    const areaLangsung = document.getElementById('areaPemeriksaanLangsung');
    const inputsLangsung = areaLangsung.querySelectorAll('input');

    tipeSelect.addEventListener('change', (e) => {
        if (e.target.value === 'langsung') {
            areaLangsung.style.display = 'block';
            inputsLangsung.forEach(input => input.setAttribute('required', 'true'));
        } else {
            areaLangsung.style.display = 'none';
            inputsLangsung.forEach(input => input.removeAttribute('required'));
        }
    });

    const searchInput = document.getElementById('searchPatient');
    const filterSelect = document.getElementById('filterTipe');

    if (searchInput) searchInput.addEventListener('input', () => renderDokterChain());
    if (filterSelect) filterSelect.addEventListener('change', () => renderDokterChain());

    renderDokterChain();

    const form = document.getElementById('formRekamMedis');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const emailTarget = document.getElementById('emailTarget').value.toLowerCase();
            const btnSubmit = form.querySelector('button[type="submit"]');

            // Cek Smart Contract Izin Pasien (menggunakan versi hash)
            const accessKey = `sc_izin_${await sha256(emailTarget + "_contract")}`;
            if (localStorage.getItem(accessKey) === 'REVOKED') {
                alert(`❌ SMART CONTRACT REJECTED: Pasien (${emailTarget}) mencabut izin akses. Transaksi dibatalkan.`); 
                return;
            }

            btnSubmit.innerText = "⏳ Sedang Menambang (Proof of Work)...";
            btnSubmit.disabled = true;

            const dataMedis = {
                tipe: document.getElementById('tipeKonsultasi').value,
                targetEmail: emailTarget,
                keluhan: document.getElementById('keluhan').value,
                diagnosa: document.getElementById('diagnosa').value,
                terapi: document.getElementById('terapi').value,
                catatanInternal: document.getElementById('catatanInternal').value,
                doctorId: activeUser,
                tensi: document.getElementById('tensi').value || null,
                nadi: document.getElementById('nadi').value || null,
                suhu: document.getElementById('suhu').value || null,
                namaRS: document.getElementById('namaRS').value || "MedBlock Online Node",
                namaDokterLengkap: document.getElementById('namaDokterLengkap').value || activeUser,
                ipfsCid: document.getElementById('lampiranMedis').files.length > 0 ?
                    generateIPFSHash(document.getElementById('lampiranMedis').files[0].name) : null
            };

            const newBlock = new Block(new Date().toISOString(), dataMedis);
            await medBlock.addBlock(newBlock);

            form.reset();
            areaLangsung.style.display = 'none';
            renderDokterChain();
            
            btnSubmit.innerText = "Enkripsi & Simpan ke Blockchain";
            btnSubmit.disabled = false;
            alert("✔️ Rekam Medis berhasil ditambang dan dirantai!");
        });
    }
}

function renderDokterChain() {
    const container = document.getElementById('chain-container');
    if (!container) return;

    const searchQuery = document.getElementById('searchPatient')?.value.toLowerCase() || '';
    const filterType = document.getElementById('filterTipe')?.value || 'all';

    container.innerHTML = '';
    let displayChain = [...medBlock.chain].reverse();

    displayChain = displayChain.filter(block => {
        if (block.data.info === "Genesis Block MedBlock") return false;
        const matchesSearch = block.data.targetEmail?.toLowerCase().includes(searchQuery);
        const matchesType = (filterType === 'all') || (block.data.tipe === filterType);
        return matchesSearch && matchesType;
    });

    if (displayChain.length === 0) {
        container.innerHTML = '<p style="text-align:center; color:#64748B; margin-top:1rem; font-size:0.8rem;">Tidak ada rekam medis yang cocok.</p>';
        return;
    }

    displayChain.forEach(block => {
        const div = document.createElement('div');
        div.className = 'chain-item';
        div.innerHTML = `
    <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
        <strong>To: ${escapeHTML(block.data.targetEmail)}</strong>
        <span style="font-size:0.75rem;">${new Date(block.timestamp).toLocaleString()}</span>
    </div>
    <div style="margin-bottom: 8px;">
        <span style="font-size:0.7rem; background:#E2E8F0; padding:2px 8px; border-radius:10px; color: #475569; font-weight:bold;">
            ${block.data.tipe === 'langsung' ? '🏥 Tatap Muka' : '🌐 Online'}
        </span>
    </div>
    <p><b>Diagnosa:</b> ${escapeHTML(block.data.diagnosa)}</p>
    <p style="color: var(--danger-red); font-size: 0.85rem; margin-top: 5px;">
        <b>🔒 Catatan Internal:</b> ${escapeHTML(block.data.catatanInternal || '-')}
    </p>
    ${block.data.ipfsCid ? `<div style="font-size:0.75rem; color:var(--primary-blue); margin-top:5px;">📎 IPFS: ${escapeHTML(block.data.ipfsCid)}</div>` : ''}
    <div class="hash-text" style="margin-top:10px;">Hash: ${block.hash.substring(0, 20)}...<br>Nonce: ${block.nonce}</div>
`;
        container.appendChild(div);
    });
}

async function initPasienUI() {
    const emailDisplay = document.getElementById('user-email-display');
    if (emailDisplay) emailDisplay.innerText = activeUser;

    const toggleAkses = document.getElementById('toggle-akses');
    
    // Obfuscate kunci otorisasi (Simulasi Smart Contract Enkripsi)
    const accessKey = `sc_izin_${await sha256(activeUser + "_contract")}`;

    if (localStorage.getItem(accessKey) === 'REVOKED') { 
        toggleAkses.checked = false; 
    } else { 
        toggleAkses.checked = true; 
        localStorage.setItem(accessKey, 'GRANTED'); 
    }

    toggleAkses.addEventListener('change', (e) => { 
        localStorage.setItem(accessKey, e.target.checked ? 'GRANTED' : 'REVOKED'); 
    });

    checkSecurityStatus(); 
    renderPasienHistory();
}

function escapeHTML(str) {
    if (!str) return "";
    return str.toString().replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

function renderPasienHistory() {
    const container = document.getElementById('riwayat-container');
    if (!container) return;
    container.innerHTML = '';
    const myHistory = medBlock.chain.filter(b => b?.data?.targetEmail === activeUser).reverse();

    if (myHistory.length === 0) {
        container.innerHTML = '<p style="text-align:center; color:#64748B; margin-top:2rem;">Belum ada riwayat medis.</p>';
        return;
    }

    myHistory.forEach(block => {
        const d = block.data;
        const div = document.createElement('div');
        div.className = 'riwayat-item';

        let headerHTML = `<div style="display:flex; justify-content:space-between; margin-bottom:12px;">
                <div>
                    <strong style="color:var(--primary-blue);">${d.namaRS}</strong><br>
                    <small>Dokter: ${d.namaDokterLengkap}</small>
                </div>
                <span style="font-size:0.75rem; background:#E2E8F0; padding:4px 8px; border-radius:12px; align-self:flex-start;">
                    ${d.tipe === 'langsung' ? '🏥 Tatap Muka' : '🌐 Online'}
                </span>
            </div>`;

        let vitalHTML = d.tipe === 'langsung' ? `
            <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:10px; margin-bottom:15px; font-size:0.8rem; background:#F1F5F9; padding:8px; border-radius:6px;">
                <div><small>Tensi:</small> <b>${d.tensi}</b></div>
                <div><small>Nadi:</small> <b>${d.nadi}</b></div>
                <div><small>Suhu:</small> <b>${d.suhu}°C</b></div>
            </div>` : '';

        div.innerHTML = `
    ${headerHTML}
    ${vitalHTML}
    <p><b>Keluhan:</b> ${escapeHTML(d.keluhan)}</p>
    <p><b>Diagnosa:</b> ${escapeHTML(d.diagnosa)}</p>
    <div style="padding:10px; background:rgba(6, 182, 212, 0.05); border-radius:6px; border-left:3px solid var(--teal-accent);">
        <b>Terapi:</b><br>${escapeHTML(d.terapi)}
    </div>
    
    ${d.ipfsCid ? `
    <div style="margin-top:10px; background:#E0E7FF; color:var(--primary-blue); padding:10px; border-radius:6px; font-size:0.85rem; border: 1px solid var(--primary-blue);">
        📄 <b>Lampiran Medis Terdeteksi (IPFS)</b><br>
        <a href="#" onclick="alert('🌐 [SIMULASI IPFS GATEWAY]...'); return false;" style="font-family:monospace; font-size:0.75rem; color: var(--primary-blue); text-decoration: underline; font-weight: bold; cursor: pointer;">
            🔗 Buka via IPFS Gateway (CID: ${escapeHTML(d.ipfsCid)})
        </a>
    </div>` : ''}
    
    <div style="font-size:0.7rem; color:var(--success-green); margin-top:10px;">
        ✔️ Terverifikasi di Ledger | Hash: ${block.hash.substring(0, 16)}...
    </div>
`;
        container.appendChild(div);
    });
}

async function checkSecurityStatus() {
    const statusBanner = document.getElementById('security-status');
    if (!statusBanner) return;
    const isValid = await medBlock.isChainValid();
    if (isValid) {
        statusBanner.className = 'security-status status-safe'; statusBanner.innerText = '✔️ Status Sistem: REKAM MEDIS AMAN TERVERIFIKASI';
    } else {
        statusBanner.className = 'security-status status-danger'; statusBanner.innerText = '❌ PERINGATAN: INTEGRITAS DATA DIMANIPULASI!';
    }
}

// LIVE SYNC P2P SIMULATION
window.addEventListener('storage', async (e) => {
    if (e.key === 'medblock_data') {
        console.log("⚡ Sinkronisasi Live Node Terdeteksi!");
        await medBlock.initialize();

        if (document.getElementById('formRekamMedis')) renderDokterChain();
        if (document.getElementById('riwayat-container')) renderPasienHistory();
        if (document.getElementById('ledger-raw-data')) {
            const display = document.getElementById('ledger-raw-data');
            const parsedData = JSON.parse(localStorage.getItem('medblock_data'));
            display.innerHTML = syntaxHighlight(parsedData);
        }
    }
});