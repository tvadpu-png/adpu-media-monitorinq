ADPU Media Monitorinq — onlayn prototip v0.2

Bu paket Cloudflare Pages + Pages Functions üçün hazırlanıb.
Axtarış API-si SearXNG açıq instansiyalarının kataloqundan işlək instansiyaları seçir və onların JSON axtarış interfeysinə sorğu göndərir. İctimai instansiyaların əlçatanlığı, limitləri və JSON formatını aktiv saxlaması dəyişə bilər; nəticələrə zəmanət verilmir.

VACİB: Cloudflare Pages dashboard-da Direct Upload (drag & drop) /functions funksiyalarını işə salmır. Git inteqrasiyası ilə deploy etmək lazımdır.

Yerləşdirmə:
1. GitHub-da yeni repository yarat: adpu-media-monitorinq (Public və ya Private).
2. Bu ZIP-i aç və içindəki index.html və functions qovluğunu repository-nin kökünə yüklə.
3. Cloudflare Dashboard -> Workers & Pages -> Create application -> Pages -> Connect to Git.
4. GitHub hesabını qoş və adpu-media-monitorinq repository-ni seç.
5. Framework preset: None; Build command: boş; Build output directory: / (və ya Cloudflare formunun tələb etdiyi root directory).
6. Save and Deploy.
7. Deploy bitəndə Cloudflare *.pages.dev ünvanı yaradacaq.

Məlumatların saxlanması:
- Xəbər arxivi və tapıntılar localStorage-da, yəni həmin brauzerdə saxlanır.
- Bu prototip ortaq hesab/çoxistifadəçili verilənlər bazası deyil.
- Arxivi JSON kimi ixrac etməyi unutma.

Məhdudiyyətlər:
- Axtarış bütün interneti indeksləmir. SearXNG instansiyalarının öz mənbə və indeksləri ilə məhdudlaşır.
- Axtarış nəticəsi başlıq və fraqment verir; tam məqalə mətni avtomatik götürülmür.
- Faiz başlıq/fraqment ilə daxil edilmiş ADPU mətni arasında sadə leksik uyğunluq göstəricisidir, semantik plagiat detektoru deyil.
- Pulsuz SearXNG instansiyalarının limitləri, mövcudluğu və anti-bot qoruması dəyişə bilər.
