/* E-BUMDesa - AI LPJ: analisis awal, tanpa mengubah atau menyimpan data */
(function () {
  'use strict';

  function pasang() {
    var area = document.getElementById('view-lpj');
    if (!area || document.getElementById('lpj-ai-panel')) return;

    var panel = document.createElement('section');
    panel.id = 'lpj-ai-panel';
    panel.className = 'no-print bg-white border border-blue-200 rounded-xl p-4 my-4';

    var judul = document.createElement('h3');
    judul.className = 'font-bold mb-2';
    judul.textContent = 'Pemeriksaan Awal LPJ dengan AI';

    var info = document.createElement('p');
    info.className = 'text-xs text-slate-600 mb-3';
    info.textContent = 'AI menganalisis ringkasan laporan dan catatan kendala. Rincian jurnal dan data pribadi pengurus tidak dikirim.';

    var label = document.createElement('label');
    label.className = 'block text-xs mb-3';

    var izin = document.createElement('input');
    izin.type = 'checkbox';
    izin.id = 'lpj-ai-izin';

    label.appendChild(izin);
    label.appendChild(document.createTextNode(
      ' Saya menyetujui pengiriman ringkasan LPJ ke layanan AI untuk dianalisis.'
    ));

    var tombol = document.createElement('button');
    tombol.type = 'button';
    tombol.className = 'bg-blue-700 text-white rounded-lg px-4 py-2 text-sm font-bold';
    tombol.textContent = 'Analisis dengan AI';

    var status = document.createElement('p');
    status.className = 'text-xs mt-3';
    status.id = 'lpj-ai-status';

    var hasil = document.createElement('pre');
    hasil.className = 'hidden whitespace-pre-wrap break-words text-xs bg-slate-50 p-3 rounded-lg mt-2';
    hasil.id = 'lpj-ai-hasil';
    var editorLabel = document.createElement('label');
    editorLabel.className = 'block text-sm font-semibold mt-4';
    editorLabel.textContent = 'Draf narasi LPJ (dapat diedit)';

    var editor = document.createElement('textarea');
    editor.id = 'lpj-ai-draft';
    editor.rows = 12;
    editor.className = 'w-full border rounded-lg p-3 text-sm mt-2';
    editor.placeholder = 'Draf narasi AI akan muncul di sini...';

    var simpan = document.createElement('button');
    simpan.type = 'button';
    simpan.className = 'bg-emerald-700 text-white rounded-lg px-4 py-2 text-sm mt-2';
    simpan.textContent = 'Simpan draf di perangkat ini';

    var muat = document.createElement('button');
    muat.type = 'button';
    muat.className = 'bg-slate-600 text-white rounded-lg px-4 py-2 text-sm mt-2';
    muat.textContent = 'Muat draf tersimpan';

    var statusSimpan = document.createElement('p');
    statusSimpan.className = 'text-xs mt-2';
    var catatan = document.createElement('p');
    catatan.className = 'text-xs text-amber-800 mt-2';
    catatan.textContent = 'Hasil AI hanya bahan pemeriksaan awal, bukan pengesahan LPJ. Periksa kembali seluruh angka dan temuan.';

    panel.append(judul, info, label, tombol, status, hasil,
  editorLabel, editor, simpan, muat, statusSimpan, catatan);

simpan.addEventListener('click', function () {
  try {
    localStorage.setItem('ebumdes_lpj_ai_draft_v1', editor.value);
    statusSimpan.textContent = 'Draf berhasil disimpan di perangkat ini.';
  } catch (e) {
    statusSimpan.textContent = 'Gagal menyimpan: ' + e.message;
  }
});

muat.addEventListener('click', function () {
  var draf = localStorage.getItem('ebumdes_lpj_ai_draft_v1');
  if (draf === null) {
    statusSimpan.textContent = 'Belum ada draf tersimpan.';
    return;
  }
  editor.value = draf;
  statusSimpan.textContent = 'Draf berhasil dimuat.';
});
    area.appendChild(panel);

    tombol.addEventListener('click', async function () {
      if (!izin.checked) {
        alert('Centang persetujuan terlebih dahulu.');
        return;
      }

      if (!window.appState || typeof window.computeBalancesForPeriod !== 'function') {
        status.textContent = 'Data LPJ belum siap. Muat ulang halaman.';
        return;
      }

      tombol.disabled = true;
      tombol.textContent = 'Sedang menganalisis...';
      status.textContent = 'Memeriksa sesi login...';
      hasil.classList.remove('hidden');
      hasil.textContent = 'Mohon tunggu.';

      try {
        var state = window.appState;
        var periode = document.getElementById('lpj-periode').value;
        var tahun = Number(document.getElementById('lpj-tahun').value) ||
          Number(state.identitas.tahun || state.tahun_buku) || 2025;

        var hitung = window.computeBalancesForPeriod(periode, tahun);
        var namaPeriode = periode === 'S1' ? 'Semester I' :
          periode === 'S2' ? 'Semester II' : 'Tahunan';

        var laporan = {
          nama_bumdesa: state.identitas.bumdes || '',
          desa: state.identitas.desa || '',
          kecamatan: state.identitas.kecamatan || '',
          kabupaten: state.identitas.kabupaten || 'Purwakarta',
          periode: namaPeriode + ' Tahun ' + tahun,
          pendapatan: Number(hitung.sums.Pendapatan) || 0,
          biaya_operasional: Number(hitung.sums.Beban) || 0,
          laba_bersih: Number(hitung.laba) || 0,
          kendala: String(state.lpjNarasi || '').slice(0, 3000),
          ringkasan_keuangan: {
            jumlah_transaksi_jurnal: Number(hitung.count) || 0,
            total_debit_periode: Number(hitung.totalD) || 0,
            total_kredit_periode: Number(hitung.totalK) || 0,
            jurnal_seimbang: Math.abs(hitung.totalD - hitung.totalK) < 0.01
          },
          catatan_metodologi: 'Angka merupakan mutasi jurnal periode terpilih, bukan otomatis saldo akhir. AI dilarang mengubah atau mengarang angka.'
        };

        var url = (localStorage.getItem('ebumdes_sb_url_v1') ||
          'https://nyxrbgzutqjlkayokaqs.supabase.co').trim();
        var key = (localStorage.getItem('ebumdes_sb_anon_key_v1') ||
          'sb_publishable_Z5JXH97v9Eh-T5VoGaTFJA_bis_w3Tv').trim();

        if (!window.supabase) throw new Error('Library Supabase tidak tersedia.');

        if (!window.__lpjAIClient) {
          window.__lpjAIClient = window.supabase.createClient(url, key);
        }

        var client = window.__lpjAIClient;
        var sesi = await client.auth.getSession();

        if (sesi.error) throw sesi.error;
        if (!sesi.data.session) throw new Error('Sesi login tidak ditemukan. Silakan login kembali.');

        status.textContent = 'Mengirim ringkasan LPJ untuk dianalisis...';

        var respons = await client.functions.invoke('lpj-ai-generate', {
          body: { report: laporan }
        });

        if (respons.error) throw respons.error;
        if (!respons.data || respons.data.success !== true) {
          throw new Error(respons.data && respons.data.error || 'Respons AI tidak sesuai.');
        }

        var data = respons.data.data || respons.data;
        status.textContent = 'Analisis selesai. Hasil tidak disimpan ke database.';
hasil.textContent = JSON.stringify(data, null, 2);

var bagian = [];

if (Array.isArray(data.sections)) {
  data.sections.forEach(function (item) {
    bagian.push((item.title || 'Bagian laporan') + '\n' + (item.content || ''));
  });
}

function tambahDaftar(judul, daftar) {
  if (!Array.isArray(daftar) || !daftar.length) return;
  bagian.push(judul + '\n' + daftar.map(function (item) {
    return '- ' + (typeof item === 'string' ? item : JSON.stringify(item));
  }).join('\n'));
}

tambahDaftar('Peringatan', data.warnings);
tambahDaftar('Data yang perlu dilengkapi', data.missing_data);
tambahDaftar('Rekomendasi', data.recommendations);
tambahDaftar('Pertanyaan tindak lanjut', data.questions);

editor.value = bagian.join('\n\n') || JSON.stringify(data, null, 2);
statusSimpan.textContent = 'Draf siap diedit. Periksa sebelum digunakan.';

      } catch (err) {
        status.textContent = 'Analisis gagal: ' + (err.message || String(err));
        hasil.textContent = '';
      } finally {
        tombol.disabled = false;
        tombol.textContent = 'Analisis dengan AI';
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', pasang);
  } else {
    pasang();
  }
})();
