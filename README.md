# Gida

Originalna balkanska party igra za 3 do 15 ljudi. Veliki ekran ide na TV ili laptop, a svako igra na svom telefonu.

## Quick start (English)

Gida is a Balkan party game for 3 to 15 people. One computer runs the server and shows the big screen; everyone plays on their own phone. The game itself is in Bosnian.

1. Install [Node.js](https://nodejs.org) 20 or newer.
2. Download this repo (**Code > Download ZIP**, then unzip) or run `git clone https://github.com/t0pa/gida.git`.
3. **Windows:** double-click `pokreni.bat`. **Mac/Linux:** in the game folder, run `npm install`, then `npm start -- --otvori`.
4. Phones join by scanning the QR code. They must be on the **same Wi-Fi** as the computer.

To stop the server, close its window or press Ctrl+C. Want to help? See [CONTRIBUTING.md](CONTRIBUTING.md).

## Pokretanje

1. Instaliraj [Node.js](https://nodejs.org) 20 ili noviji.
2. Skini igru (**Code > Download ZIP**) i raspakuj je.
3. Dvoklikni na `pokreni.bat`. Prvo pokretanje skida dvije male biblioteke i traži internet, a poslije igra radi i bez njega.
4. Otvori se veliki ekran. Prebaci ga na TV (HDMI) i pritisni F11.
5. Igrači se spoje na **isti Wi-Fi**, skeniraju QR kod i upišu nadimak.
6. Igru bira domaćin, na računaru ili na telefonu prvog prijavljenog igrača.

Bez `pokreni.bat`: `npm install`, zatim `npm start`.

## Igre

| Igra | Ukratko |
| --- | --- |
| Sklepaj ga | Jedan crta glavu, drugi trup, treći noge, a niko ne vidi šta je bilo prije. Kum liku daje ime. Domaćin na početku bira da li se crta od glave ili od nogu. |
| Uljez | Svi dobiju riječ, a impostor samo trag. Vidi se samo dok držiš prst na karti. Pričate u krug, pa glasate ko je uljez. Na kraju uljez pogađa riječ: ako uspije, uzima sve bodove runde. |
| Ko sam ja? | Drugi ti smisle lika, a ti pitanjima otkrivaš ko si. Dvije minute po potezu, u krug dok svi ne pogode ili dok domaćin ne završi igru. |
| Začini! | Odgovori na situaciju i ubaci tuđu riječ. Najbolje fore dobijaju čvarke. |
| Majstor i šegrt | Jedan počne crtež i ode, drugi ga završi, a ne zna šta je. Ostali pogađaju. |
| Selo priča | Sami pišete pitanja (ili ih daje Gida) i glasate ko bi to od vas uradio. Optuženi se brani, selo presuđuje. |

Paketi pitanja: **Porodični** i **18+**. Pitanja se ne ponavljaju dok ne potrošite cijeli paket ili ne ugasite igru.

## Telefon ne može da otvori igru?

- **Windows Firewall:** kad Windows prvi put pita, dozvoli Node.js na *privatnim* mrežama. Ako je prozor već odbijen: Windows sigurnost > Zaštitni zid > Dozvoli aplikaciju > Node.js > Privatno.
- **Gostinski Wi-Fi** često ne dozvoljava uređajima da se vide. Koristite glavnu mrežu ili hotspot sa telefona.
- **Mobilni podaci:** telefon mora biti na Wi-Fi mreži, ne na 4G/5G.
- **Pogrešna adresa:** ako računar ima više mreža, na velikom ekranu pritisni „Kod ne radi? Druga adresa“.

Ako se telefon zaključa ili stranica zatvori, otvori istu adresu ponovo. Vraćaš se u igru sa istim bodovima.

## Profilna slika

Svako na početku dobije crtež, a dugme „Slikaj se“ na telefonu otvara kameru. Slika se vidi svima u sobi, može se mijenjati između igara i ne snima se na računar: nestaje kad ugasiš Gidu.

## Crtanje

Na telefonu imaš olovku, kantu, kocku, krug, trougao i gumicu, devet boja i klizač za debljinu. Oblik razvučeš prstom, a dodir bez povlačenja daje gotovu veličinu. U igri „Sklepaj ga“ dio preko isprekidane linije vidi sljedeći igrač, a crtež se može predati tek poslije pet sekundi.

## Dodavanje pitanja

Sadržaj je u `server/sadrzaj/`, običan tekst pod navodnicima. Poslije izmjene ponovo pokreni igru. Test očekuje tačan broj stavki u paketu, pa promijeni i taj broj u `test/sadrzaj.test.js`.

## Razvoj

`npm test` provjerava pravila i odigra svih šest modova sa 3, 8 i 15 simuliranih igrača. Novi mod je jedna datoteka u `server/modovi/`, upisana u `server/soba.js`, plus prikazi u `public/ekran` i `public/telefon` i opis u `public/zajednicko/modovi.js`.

Fontovi Shrikhand i Sofia Sans su pod licencom SIL OFL, priloženom uz njih.

## Doprinos i licenca

Greške i ideje idu u [issues](https://github.com/t0pa/gida/issues), a izmjene kroz pull request. Detalji su u [CONTRIBUTING.md](CONTRIBUTING.md). Kod i sadržaj su pod licencom [MIT](LICENSE).
