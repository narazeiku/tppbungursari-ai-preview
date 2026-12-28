
/* E-BUMDesa - AI LPJ dengan penyimpanan database dan persetujuan */
(function () {
  'use strict';

  var currentDraftId = null;

  function pasang() {
    var area = document.getElementById('view-lpj');
    if (!area || document.getElementById('lpj-ai-panel')) return;

    var panel = document.createElement('section');
    panel.id = 'lpj-ai-panel';
    panel.className = 'no-print bg-white border border-blue-200 rounded-xl p-4 my-4';

    function buat(tag, cls, isi) {
      var el = document.createElement(tag);
      if (cls) el.className = cls;
      if (isi !== undefined) el.textContent = isi;
      return el;
    }

    var judul = buat('h3', 'font-bold mb-2',
      'Pemeriksaan Awal LPJ dengan AI');

    var info = buat('p', 'text-xs text-slate-600 mb-3',
      'AI menganalisis ringkasan laporan. Periksa kembali hasil sebelum disimpan atau disetujui.');

    var label = buat('label', 'block text-xs mb-3');
    var izin = document.createElement('input');
    izin.type = 'checkbox';
    izin.id = 'lpj-ai-izin';
    label.append(izin, document.createTextNode(
      ' Saya menyetujui pengiriman ringkasan LPJ ke layanan AI untuk dianalisis.'
    ));

    var tombolAI = buat('button',
      'bg-blue-700 text-white rounded-lg px-4 py-2 text-sm font-bold',
      'Analisis dengan AI');
    tombolAI.type = 'button';

    var status = buat('p', 'text-xs mt-3');
    var hasil = buat('pre',
      'hidden whitespace-pre-wrap break-words text-xs bg-slate-50 p-3 rounded-lg mt-2');

    var editorLabel = buat('label',
      'block text-sm font-semibold mt-4',
      'Draf narasi LPJ (dapat diedit)');

    var editor = document.createElement('textarea');
    editor.id = 'lpj-ai-draft';
    editor.rows = 12;
    editor.className = 'w-full border rounded-lg p-3 text-sm mt-2';
    editor.placeholder = 'Draf narasi AI akan muncul di sini...';

    var tahunLabel = buat('label',
      'block text-xs font-semibold mt-3',
      'Tahun buku draf');

    var tahunInput = document.createElement('input');
    tahunInput.type = 'text';
    tahunInput.id = 'lpj-ai-tahun';
    tahunInput.className = 'w-full border rounded-lg p-2 text-sm mt-1';
    tahunInput.value = String(
      window.appState &&
      (window.appState.identitas.tahun || window.appState.tahun_buku) ||
      new Date().getFullYear()
    );

    var simpanLokal = buat('button',
      'bg-slate-600 text-white rounded-lg px-3 py-2 text-sm mt-3 mr-2',
      'Simpan di perangkat');
    simpanLokal.type = 'button';

    var muatLokal = buat('button',
      'bg-slate-600 text-white rounded-lg px-3 py-2 text-sm mt-3',
      'Muat dari perangkat');
    muatLokal.type = 'button';

    var simpanDB = buat('button',
      'bg-emerald-700 text-white rounded-lg px-3 py-2 text-sm mt-3 mr-2',
      'Simpan ke database');
    simpanDB.classList.add('hidden');

    var muatDB = buat('button',
      'bg-indigo-700 text-white rounded-lg px-3 py-2 text-sm mt-3',
      'Muat draf database');
    muatDB.type = 'button';

    var setujui = buat('button',
      'bg-amber-600 text-white rounded-lg px-3 py-2 text-sm mt-3',
      'Setujui draf');
    setujui.type = 'button';
setujui.disabled = true;
setujui.classList.add('hidden');

    var statusSimpan = buat('p', 'text-xs mt-3');
    var catatan = buat('p',
      'text-xs text-amber-800 mt-3',
      'Hasil AI bukan pengesahan LPJ. Persetujuan hanya dapat dilakukan oleh Direktur, Bendahara, atau Sekretaris.');

    panel.append(
      judul, info, label, tombolAI, status, hasil,
      editorLabel, editor, tahunLabel, tahunInput,
      simpanLokal, muatLokal,
      buat('hr', 'my-4'),
      simpanDB, muatDB, setujui,
      statusSimpan, catatan
    );

    area.appendChild(panel);

    function getClient() {
      var url = (localStorage.getItem('ebumdes_sb_url_v1') ||
        'https://nyxrbgzutqjlkayokaqs.supabase.co').trim();

      var key = (localStorage.getItem('ebumdes_sb_anon_key_v1') ||
        'sb_publishable_Z5JXH97v9Eh-T5VoGaTFJA_bis_w3Tv').trim();

      if (!window.supabase) {
        throw new Error('Library Supabase tidak tersedia.');
      }

      if (!window.__lpjAIClient) {
        window.__lpjAIClient = window.supabase.createClient(url, key);
      }

      return window.__lpjAIClient;
    }

    async function getContext() {
      var client = getClient();
      var sesi = await client.auth.getSession();

      if (sesi.error) throw sesi.error;
      if (!sesi.data.session) {
        throw new Error('Sesi login tidak ditemukan. Silakan login kembali.');
      }

      var state = window.appState;
      if (!state || !state.bumdes_id) {
        throw new Error('Identitas BUMDesa belum tersedia. Muat ulang halaman.');
      }

      return {
        client: client,
        user: sesi.data.session.user,
        bumdesId: String(state.bumdes_id)
      };
    }

    async function cekJabatan(ctx) {
      var hasilRole = await ctx.client
        .from('bumdes_members')
        .select('role')
        .eq('bumdes_id', ctx.bumdesId)
        .eq('user_id', ctx.user.id)
        .eq('is_active', true)
        .maybeSingle();

      if (hasilRole.error) throw hasilRole.error;

      var role = String(
  hasilRole.data && hasilRole.data.role || ''
).trim().toLowerCase();

return ['direktur', 'bendahara', 'sekretaris'].indexOf(role) !== -1;
    }
(async function () {
  try {
    var ctx = await getContext();
    var bolehSimpan = await cekJabatan(ctx);
    simpanDB.classList.toggle('hidden', !bolehSimpan);
  } catch (e) {
    simpanDB.classList.add('hidden');
  }
})();
    simpanLokal.addEventListener('click', function () {
      try {
        localStorage.setItem('ebumdes_lpj_ai_draft_v1', editor.value);
        statusSimpan.textContent = 'Draf tersimpan di perangkat ini.';
      } catch (e) {
        statusSimpan.textContent = 'Gagal menyimpan: ' + e.message;
      }
    });

    muatLokal.addEventListener('click', function () {
      var draf = localStorage.getItem('ebumdes_lpj_ai_draft_v1');
      if (draf === null) {
        statusSimpan.textContent = 'Belum ada draf tersimpan di perangkat.';
        return;
      }
      editor.value = draf;
      statusSimpan.textContent = 'Draf perangkat berhasil dimuat.';
    });

    simpanDB.addEventListener('click', async function () {
      if (!editor.value.trim()) {
        statusSimpan.textContent = 'Isi draf masih kosong.';
        return;
      }

      simpanDB.disabled = true;
      statusSimpan.textContent = 'Menyimpan draf ke database...';

      try {
        var ctx = await getContext();
        var payload = {
          tahun_buku: tahunInput.value.trim(),
          isi_draf: editor.value
        };

        if (!payload.tahun_buku) {
          throw new Error('Tahun buku harus diisi.');
        }

        var respons;

        if (currentDraftId) {
          respons = await ctx.client
            .from('lpj_ai_drafts')
            .update(payload)
            .eq('id', currentDraftId)
            .eq('status', 'draft')
            .select('id')
            .maybeSingle();
        } else {
          respons = await ctx.client
            .from('lpj_ai_drafts')
            .insert({
              bumdes_id: ctx.bumdesId,
              user_id: ctx.user.id,
              tahun_buku: payload.tahun_buku,
              isi_draf: payload.isi_draf,
              status: 'draft'
            })
            .select('id')
            .single();
        }

        if (respons.error) throw respons.error;
        if (!respons.data) {
          throw new Error('Draf tidak tersimpan. Periksa status draf dan hak akses.');
        }

        currentDraftId = respons.data.id;
        statusSimpan.textContent =
          'Draf berhasil disimpan ke database. ID: ' + currentDraftId;

      } catch (e) {
        statusSimpan.textContent = 'Gagal menyimpan: ' + e.message;
      } finally {
        simpanDB.disabled = false;
      }
    });

    muatDB.addEventListener('click', async function () {
      muatDB.disabled = true;
      statusSimpan.textContent = 'Mengambil draf dari database...';

      try {
        var ctx = await getContext();
var bolehEditDraft = await cekJabatan(ctx);

var query = ctx.client
  .from('lpj_ai_drafts')
  .select('id,tahun_buku,isi_draf,status,created_at')
  .eq('bumdes_id', ctx.bumdesId);

query = query.eq(
  'status',
  bolehEditDraft ? 'draft' : 'approved'
);

var respons = await query
  .order('created_at', { ascending: false })
  .limit(1)
  .maybeSingle();

        if (respons.error) throw respons.error;

        if (!respons.data) {
  currentDraftId = null;
  setujui.classList.add('hidden');
  setujui.disabled = true;
  statusSimpan.textContent = 'Belum ada draf aktif di database.';
  return;
        }

        currentDraftId = respons.data.id;
        editor.value = respons.data.isi_draf;
        tahunInput.value = respons.data.tahun_buku;
        statusSimpan.textContent =
          'Draf database berhasil dimuat. Status: ' + respons.data.status;

        var bolehSetuju = await cekJabatan(ctx);
var statusDraft = respons.data.status;
var bisaEdit = statusDraft === 'draft' && bolehSetuju;

editor.readOnly = !bisaEdit;
simpanDB.classList.toggle('hidden', !bisaEdit);
setujui.classList.toggle('hidden', !bisaEdit);
setujui.disabled = !bisaEdit;

if (statusDraft !== 'draft') {
  statusSimpan.textContent +=
    ' Draf sudah disetujui atau ditolak sehingga tidak dapat diedit.';
} else if (!bolehSetuju) {
  statusSimpan.textContent +=
    ' Jabatan Anda hanya memiliki hak untuk membaca draf.';
      }
      } catch (e) {
        statusSimpan.textContent = 'Gagal memuat: ' + e.message;
      } finally {
        muatDB.disabled = false;
      }
    });

    setujui.addEventListener('click', async function () {
      if (!currentDraftId) {
        statusSimpan.textContent = 'Muat draf database terlebih dahulu.';
        return;
      }

      if (!confirm('Setujui draf LPJ ini? Draf yang disetujui tidak dapat diedit lagi melalui fitur ini.')) {
        return;
      }

      setujui.disabled = true;
      statusSimpan.textContent = 'Memproses persetujuan...';

      try {
        var ctx = await getContext();
        var bolehSetuju = await cekJabatan(ctx);

        if (!bolehSetuju) {
          throw new Error('Hanya Direktur, Bendahara, atau Sekretaris yang dapat menyetujui.');
        }

        var respons = await ctx.client.rpc('approve_lpj_ai_draft', {
          p_draft_id: currentDraftId
        });

        if (respons.error) throw respons.error;

        statusSimpan.textContent =
          'Draf berhasil disetujui dan tercatat di database.';
        currentDraftId = null;
        editor.readOnly = true;

      } catch (e) {
        statusSimpan.textContent = 'Persetujuan gagal: ' + e.message;
        setujui.disabled = false;
      }
    });

    tombolAI.addEventListener('click', async function () {
      if (!izin.checked) {
        alert('Centang persetujuan terlebih dahulu.');
        return;
      }

      if (!window.appState ||
          typeof window.computeBalancesForPeriod !== 'function') {
        status.textContent = 'Data LPJ belum siap. Muat ulang halaman.';
        return;
      }

      tombolAI.disabled = true;
      tombolAI.textContent = 'Sedang menganalisis...';
      status.textContent = 'Memeriksa sesi login...';
      hasil.classList.remove('hidden');
      hasil.textContent = 'Mohon tunggu.';

      try {
        var state = window.appState;
        var periodeEl = document.getElementById('lpj-periode');
        var tahunEl = document.getElementById('lpj-tahun');

        if (!periodeEl || !tahunEl) {
          throw new Error('Pilihan periode atau tahun LPJ tidak ditemukan.');
        }

        var periode = periodeEl.value;
        var tahun = Number(tahunEl.value) ||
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
          catatan_metodologi:
            'Angka merupakan mutasi jurnal periode terpilih, bukan otomatis saldo akhir. AI dilarang mengubah atau mengarang angka.'
        };

        var ctx = await getContext();
        status.textContent = 'Mengirim ringkasan LPJ untuk dianalisis...';

        var respons = await ctx.client.functions.invoke('lpj-ai-generate', {
          body: { report: laporan }
        });

        if (respons.error) throw respons.error;
        if (!respons.data || respons.data.success !== true) {
          throw new Error(respons.data && respons.data.error ||
            'Respons AI tidak sesuai.');
        }

        var data = respons.data.data || respons.data;
        hasil.textContent = JSON.stringify(data, null, 2);

        var bagian = [];

        if (Array.isArray(data.sections)) {
          data.sections.forEach(function (item) {
            bagian.push((item.title || 'Bagian laporan') +
              '\n' + (item.content || ''));
          });
        }

        function tambahDaftar(judul, daftar) {
          if (!Array.isArray(daftar) || !daftar.length) return;
          bagian.push(judul + '\n' + daftar.map(function (item) {
            return '- ' + (typeof item === 'string' ?
              item : JSON.stringify(item));
          }).join('\n'));
        }

        tambahDaftar('Peringatan', data.warnings);
        tambahDaftar('Data yang perlu dilengkapi', data.missing_data);
        tambahDaftar('Rekomendasi', data.recommendations);
        tambahDaftar('Pertanyaan tindak lanjut', data.questions);

        editor.value = bagian.join('\n\n') ||
          JSON.stringify(data, null, 2);
        tahunInput.value = String(tahun);
        currentDraftId = null;
        setujui.classList.add('hidden');
        editor.readOnly = false;
        setujui.disabled = true;

        status.textContent = 'Analisis selesai. Periksa dan edit draf sebelum menyimpan.';
        statusSimpan.textContent = 'Draf AI siap diedit. Belum tersimpan ke database.';

      } catch (e) {
        status.textContent = 'Analisis gagal: ' + (e.message || String(e));
        hasil.textContent = '';
      } finally {
        tombolAI.disabled = false;
        tombolAI.textContent = 'Analisis dengan AI';
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', pasang);
  } else {
    pasang();
  }
})();
