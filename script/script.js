// Basic interactions for all pages (init runs even if script loads after DOMContentLoaded)
async function appInit() {
	// Load HTML templates into placeholders
	const loadTemplate = (selector, relativePath) => {
		const el = document.querySelector(selector);
		if (!el) return;
		fetch(relativePath)
			.then((res) => {
				if (!res.ok) throw new Error(`Gagal memuat ${relativePath}`);
				return res.text();
			})
			.then((html) => {
				el.innerHTML = html;
			})
			.catch((err) => {
				console.error('Template error:', err);
			});
	};

	// From index.html (in pages/), templates sit under pages/template/
	loadTemplate('#tpl-header', './template/header.html');
	loadTemplate('#tpl-nav', './template/nav.html');
	loadTemplate('#tpl-footer', './template/footer.html');

	const navLinks = document.querySelectorAll('.navbar .nav-link');
	navLinks.forEach((link) => {
		link.addEventListener('click', (e) => {
			const href = link.getAttribute('href');
			if (href && href.startsWith('#')) {
				e.preventDefault();
				const target = document.querySelector(href);
				if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
			}
		});
	});

	const btnSearch = document.getElementById('btnSearch');
	const searchLocation = document.getElementById('searchLocation');
	const searchType = document.getElementById('searchType');
	if (btnSearch) {
		btnSearch.addEventListener('click', () => {
			const loc = (searchLocation?.value || '').trim();
			const type = (searchType?.value || '').trim();
			const query = [loc && `lokasi=${encodeURIComponent(loc)}`, type && `tipe=${encodeURIComponent(type)}`]
				.filter(Boolean)
				.join('&');
			const url = `#listings${query ? '?' + query : ''}`;
			const target = document.getElementById('listings');
			if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
			console.log('Cari klik:', { lokasi: loc, tipe: type, url });
		});
	}

	const form = document.getElementById('contactForm');
	if (form) {
		form.addEventListener('submit', (e) => {
			e.preventDefault();
			const data = {
				name: document.getElementById('name')?.value.trim(),
				email: document.getElementById('email')?.value.trim(),
				phone: document.getElementById('phone')?.value.trim(),
				message: document.getElementById('message')?.value.trim(),
			};
			// Placeholder submission: show a simple alert. Replace with real API later.
			alert('Terima kasih! Kami akan menghubungi Anda segera.');
			console.log('Form submitted:', data);
			form.reset();
		});
	}

	// ===== Supabase client and data fetching for products =====
	try {
		// Ensure Supabase JS is loaded (CDN). Some pages inject header template via innerHTML which doesn't execute scripts.
		const ensureSupabase = async () => {
			if (window.supabase) return true;
			return new Promise((resolve) => {
				const s = document.createElement('script');
				s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
				s.async = true;
				s.onload = () => resolve(true);
				s.onerror = () => resolve(false);
				document.head.appendChild(s);
			});
		};

		const SUPABASE_URL = 'https://lxnjtsxagmlveyztvund.supabase.co';
		const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx4bmp0c3hhZ21sdmV5enR2dW5kIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUwMjkwNzQsImV4cCI6MjA4MDYwNTA3NH0.eLAQjArxHnr39NP5KP1m5LcW_jiXTCFNys6msQyq-ME';
		const hasSb = await ensureSupabase();
		const sb = hasSb ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

		const currencyIDR = (n) => {
			try { return new Intl.NumberFormat('id-ID').format(n); } catch { return String(n); }
		};

		const buildCardHtml = (item) => {
			const title = item.title || 'Properti';
			const type = item.zoning ? 'tanah' : (item.type || 'rumah'); // fallback
			const price = item.price_idr || 0;
			const location = item.address || '-';
			const size = item.land_area_m2 || item.size || null;
			const beds = item.beds || null;
			const baths = item.baths || null;
			const image = item.cover_url || item.photo_url || 'https://images.unsplash.com/photo-1560185007-5df7b4731d8f?auto=format&fit=crop&w=800&q=80';
			const query = new URLSearchParams({ id: String(item.id || '') }).toString();

			return `
			<div class="col-md-6 col-lg-4">
			  <div class="card h-100 border-0 shadow-sm rounded-4 overflow-hidden">
				<div class="card-img-wrapper bg-secondary position-relative">
				  <img src="${image}" alt="Properti">
				  <span class="badge bg-gold position-absolute top-0 start-0 m-3 px-3 py-2 rounded-pill">Dijual</span>
				</div>
				<div class="card-body p-4">
				  <h5 class="card-title fw-bold">${title}</h5>
				  <p class="card-text text-secondary small mb-3"><i class="fa-solid fa-map-pin me-1"></i> ${location}</p>
				  <div class="d-flex justify-content-between border-top pt-3 mb-3 text-secondary small">
					<span>${beds ? `<i class='fa-solid fa-bed text-gold'></i> ${beds} Bed` : ''}</span>
					<span>${baths ? `<i class='fa-solid fa-bath text-gold'></i> ${baths} Bath` : ''}</span>
					<span>${size ? `<i class='fa-solid fa-ruler-combined text-gold'></i> ${size}m²` : ''}</span>
				  </div>
				  <div class="d-flex justify-content-between align-items-center">
					<span class="fs-5 fw-bold text-gold">Rp ${currencyIDR(price)}</span>
										<a class="btn btn-dark btn-sm rounded-3" href="./detailproperti.html?${query}"><i class="fa-solid fa-arrow-right"></i></a>
				  </div>
				</div>
			  </div>
			</div>`;
		};

		const renderToContainer = (container, items, maxItems) => {
			if (!container) return;
			const subset = typeof maxItems === 'number' ? items.slice(0, maxItems) : items;
			container.innerHTML = subset.map(buildCardHtml).join('');
		};

		const fetchListings = async (filters = {}) => {
			if (!sb) return [];
			let q = sb
				.from('listings')
				.select('id,title,description,address,google_maps_url,land_area_m2,price_idr,agent_name,agent_code')
				.order('created_at', { ascending: false })
				.limit(48);

			// Apply filters: location (address ilike), price range
			if (filters.location) {
				q = q.ilike('address', `%${filters.location}%`);
			}
			if (typeof filters.minPrice === 'number') {
				q = q.gte('price_idr', filters.minPrice);
			}
			if (typeof filters.maxPrice === 'number') {
				q = q.lte('price_idr', filters.maxPrice);
			}

			const { data, error } = await q;
			if (error) { console.error('Supabase error:', error); return []; }

			// Fetch first photo per listing (optional join-like step)
			const listingIds = (data || []).map(d => d.id);
			let photosMap = new Map();
			if (listingIds.length) {
				const { data: photos } = await sb
					.from('listing_photos')
					.select('listing_id,photo_url,sort_order')
					.in('listing_id', listingIds)
					.order('sort_order');
				(photos || []).forEach(p => {
					if (!photosMap.has(p.listing_id)) photosMap.set(p.listing_id, p.photo_url);
				});
			}

			return (data || []).map(d => ({
				...d,
				cover_url: photosMap.get(d.id)
			}));
		};

		// Render on index.html (home grid) and products.html (productsGrid)
		const homeGrid = document.getElementById('homeProductsGrid');
		const productsGrid = document.getElementById('productsGrid');

		const showLoading = (el) => { if (el) el.innerHTML = '<div class="text-center w-100 py-3"><div class="spinner-border text-gold" role="status"></div></div>'; };
		const showError = (el, msg) => { if (el) el.innerHTML = `<div class="alert alert-warning">${msg}</div>`; };

		(async () => {
			try {
				showLoading(homeGrid);
				showLoading(productsGrid);
				const items = await fetchListings();
				if (homeGrid) renderToContainer(homeGrid, items, 6);
				if (productsGrid) renderToContainer(productsGrid, items);
			} catch (e) {
				console.error(e);
				showError(homeGrid, 'Gagal memuat listing.');
				showError(productsGrid, 'Gagal memuat listing.');
			}
		})();

		// Hook products page filters to Supabase queries
		const inpLoc = document.getElementById('prodLocation');
		const selType = document.getElementById('prodType');
		const selSort = document.getElementById('prodSort');
		const priceMin = document.getElementById('prodPriceMin');
		const priceMax = document.getElementById('prodPriceMax');
		const btn = document.getElementById('btnProdFilter');
		if (productsGrid && btn) {
			btn.addEventListener('click', async () => {
				showLoading(productsGrid);
				const loc = (inpLoc?.value || '').trim();
				const min = Number(priceMin?.value || 0);
				const maxLimit = Number(priceMax?.max || Number.MAX_SAFE_INTEGER);
				const max = Number(priceMax?.value || maxLimit);

				let items = await fetchListings({ location: loc, minPrice: min, maxPrice: max });
				// Client-side sort fallback
				const sort = selSort?.value;
				if (sort === 'termurah' || sort === 'termahal') {
					items.sort((a, b) => sort === 'termurah' ? a.price_idr - b.price_idr : b.price_idr - a.price_idr);
				}
				renderToContainer(productsGrid, items);
				const countEl = document.getElementById('prodCount');
				if (countEl) countEl.textContent = `${items.length} produk`;
			});
		}

		// ===== Admin: submit form to Supabase (basic insert) =====
		const adminForm = document.getElementById('adminAddLandForm');
		if (adminForm) {
			// Enhance image input UX: enforce max 3 selection and show count
			const imgInput = document.getElementById('fld_photos');
			if (imgInput) {
				imgInput.setAttribute('accept', 'image/*');
				imgInput.addEventListener('change', () => {
					const count = imgInput.files?.length || 0;
					// Show simple feedback via aria-label/title
					imgInput.title = `Dipilih ${count} file (maks 3)`;
					if (count > 3) {
						alert('Maksimal 3 gambar. Pilih hingga 3 file.');
						// Reset selection to prevent over-limit
						imgInput.value = '';
					}
				});
			}
			adminForm.addEventListener('submit', async (e) => {
				e.preventDefault();
				if (!sb) {
					alert('Supabase belum siap. Periksa koneksi CDN atau kunci proyek.');
					return;
				}
				// Validate minimal/maksimal jumlah foto (min 1, max 3)
				const get = (id) => document.getElementById(id);
				const filesInput = get('fld_photos');
				const files = filesInput?.files || [];
				if (!files.length || files.length < 1) {
					alert('Unggah minimal 1 gambar untuk listing.');
					return;
				}
				if (files.length > 3) {
					alert('Maksimal 3 gambar per listing. Pilih hingga 3 file.');
					return;
				}
				// UI state: disable button and show saving
				const submitBtn = adminForm.querySelector('button[type="submit"]');
				const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';
				if (submitBtn) { submitBtn.disabled = true; submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Menyimpan...'; }
				const payload = {
					title: get('fld_title')?.value || '',
					description: get('fld_description')?.value || '',
					address: get('fld_address')?.value || '',
					google_maps_url: get('fld_maps')?.value || '',
					land_area_m2: Number(get('fld_area')?.value || 0),
					dimensions: get('fld_dimensions')?.value || null,
					zoning: get('fld_zoning')?.value || null,
					price_idr: Number(get('fld_price')?.value || 0),
					certificate_type: get('fld_cert_type')?.value || null,
					certificate_number: get('fld_cert_number')?.value || null,
					doc_imb: Boolean(get('chk_imb')?.checked),
					doc_pbb_paid: Boolean(get('chk_pbb')?.checked),
					doc_no_dispute: Boolean(get('chk_no_dispute')?.checked),
					doc_road_access: Boolean(get('chk_road')?.checked),
					video_url: get('fld_video_url')?.value || null,
					owner_name: get('fld_owner_name')?.value || '',
					owner_phone: get('fld_owner_phone')?.value || '',
					owner_email: get('fld_owner_email')?.value || '',
					owner_id_type: get('fld_owner_id_type')?.value || '',
					owner_id_scan_url: get('fld_owner_id_scan_url')?.value || '',
					owner_nik: get('fld_owner_nik')?.value || '',
					agent_name: get('fld_agent_name')?.value || 'Budi Santoso',
					agent_code: get('fld_agent_code')?.value || 'JUTA001',
				};
				try {
					const { data, error } = await sb.from('listings').insert(payload).select('id');
					if (error) throw error;
					const newId = data?.[0]?.id;
					// Upload photos to Storage and insert into listing_photos
					if (newId && files.length) {
						const bucket = 'listing-photos';
						for (let i = 0; i < files.length; i++) {
							const file = files[i];
							const path = `listings/${newId}/${Date.now()}_${encodeURIComponent(file.name)}`;
							// Pastikan tipe file didukung (gambar)
							const isImage = file.type.startsWith('image/');
							if (!isImage) {
								console.warn('File bukan gambar, dilewati:', file.name);
								continue;
							}
							const { error: upErr } = await sb.storage.from(bucket).upload(path, file, {
								upsert: false,
								cacheControl: '3600',
								contentType: file.type || 'image/jpeg'
							});
							if (upErr) { console.warn('Upload gagal:', upErr); continue; }
							const { data: pub } = sb.storage.from(bucket).getPublicUrl(path);
							await sb.from('listing_photos').insert({ listing_id: newId, photo_url: pub.publicUrl, sort_order: i });
						}
						// Jika tidak ada yang terunggah (semua gagal), beri peringatan
						const { data: photosAfter } = await sb.from('listing_photos').select('id').eq('listing_id', newId);
						if (!photosAfter || !photosAfter.length) {
							alert('Gambar gagal diunggah ke bucket. Periksa izin Storage/RLS.');
						}
					}
					// Success: redirect to detail page
					window.location.href = `/detailproperti.html?id=${newId}`;
				} catch (err) {
					console.error('Insert error:', err);
					const msg = err?.message || err?.error_description || 'Gagal mempublikasikan listing. Periksa koneksi/izin RLS.';
					alert(msg);
				}
				finally {
					if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = originalBtnHtml; }
				}
			});
		}
	} catch (err) {
		console.error('Supabase init/render error:', err);
	}
}

if (document.readyState === 'loading') {
	document.addEventListener('DOMContentLoaded', appInit);
} else {
	appInit();
}
