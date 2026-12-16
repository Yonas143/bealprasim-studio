# Bealprasim Studio

[Open the live portfolio](https://bealprasim-studio.vercel.app/) · [Design notes](DESIGN.md) · [MIT license](LICENSE)

A static developer portfolio with a draggable name, original project illustrations and a searchable menu. It runs with plain HTML, CSS and JavaScript. All fonts and scripts load locally.

![The portfolio homepage with draggable white letters on a dark background](docs/home.png)

## Run locally

Clone this repository, enter the project folder and serve the site directory.

```sh
git clone https://github.com/Yonas143/bealprasim-studio.git
cd bealprasim-studio
python3 -m http.server 4772 --bind 127.0.0.1 --directory site
```

Open [localhost on port 4772](http://127.0.0.1:4772/). There is no install step, build command or API key.

## Try it

- Drag the letters or smiley. Use **Shuffle** and **Reset** to rearrange the name with a keyboard or by touch.
- Open **Menu** or press **Ctrl+K** or **Command+K**. Search for a project, section or technology. Press **Esc** to close the menu.
- Choose **Copy email** in the contact section. If the browser blocks clipboard access, the address stays selected for manual copying.

## Make it yours

1. Change the name, biography, project entries, social links and email in [site/index.html](site/index.html). Search reads the project entries directly.
2. Replace the two references to `assets/portrait.svg` with your own photo. The public source includes a monogram because the live portrait has no documented reuse license.
3. Edit the letters and their desktop and mobile positions in [site/letters.js](site/letters.js). If your name has a different length, update the row spans, angle arrays and offsets in `compose()` to match.
4. Adjust the time zone in [site/main.js](site/main.js) and the palette and type in [site/style.css](site/style.css).
5. Publish only `site/` as a static directory. On Vercel, use `site` as the root directory and leave the build command empty. To allow search indexing, remove the robots meta tag in the HTML and the matching header in [site/vercel.json](site/vercel.json).

## Credits and licensing

The [MIT license](LICENSE) covers the original code, documentation and illustrations. The sample profile and project information comes from [Bealprasim Demere’s portfolio](https://www.prasimbaal.ninja/). Replace personal details with your own before publishing a fork. The map illustration is conceptual.

[HelloVibe](https://hellovibe.co/) inspired the interactive typography. [Kirubel Kibru’s portfolio](https://kirubel-kibru.vercel.app/) inspired the search and contact controls.

Matter.js 0.20.0 uses the MIT license. Anton, Geist and Caveat use the SIL Open Font License 1.1. Their [original notices](site/assets/licenses.txt) are included.
