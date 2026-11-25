<p>
  <a href="https://kiarashfa.github.io/Xematics/">
    <img src="apps/web/public/og-image.jpg" alt="Xematics: Publication-ready network diagrams." width="100%">
  </a>
</p>

<div align="center">

[![Live site](https://img.shields.io/badge/Live_site-kiarashfa.github.io%2FXematics-5b9bd5?style=for-the-badge)](https://kiarashfa.github.io/Xematics/) [![Donate with PayPal](https://img.shields.io/badge/Donate_on_PayPal-00457C?style=for-the-badge&logo=paypal&logoColor=white)](https://www.paypal.com/donate/?hosted_button_id=S3BD5XFBMMWSJ) [![Buy Me a Coffee](https://img.shields.io/badge/Buy_Me_a_Coffee-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black)](https://www.buymeacoffee.com/kiarashfa)

![Website status](https://img.shields.io/website?url=https%3A%2F%2Fkiarashfa.github.io%2FXematics%2F&label=website&style=flat) ![Deployment](https://img.shields.io/github/deployments/kiarashfa/Xematics/github-pages?style=flat) ![Last commit](https://img.shields.io/github/last-commit/kiarashfa/Xematics?style=flat) ![Commit activity](https://img.shields.io/github/commit-activity/y/kiarashfa/Xematics?style=flat) ![Created](https://img.shields.io/github/created-at/kiarashfa/Xematics?style=flat) ![Stars](https://img.shields.io/github/stars/kiarashfa/Xematics?style=flat)

</div>

**Xematics** turns a simple description of a neural network into a publication-quality diagram: type the architecture and get a clean figure for your paper, thesis or slides.

Write the architecture as a shorthand like 784-16-10, or as YAML with layer names and options, pick one of five styles, and export vector figures as SVG, PNG, PDF or TikZ for LaTeX. It draws dense layers, convolutional and recurrent networks, transformers with attention, GANs and autoencoders, with skip connections and parameter counts. There is no account and nothing is uploaded, and the diagrams you create are yours to use for any purpose.

Under the hood, it is built with Astro and Svelte on a separate engine package that parses the shorthand or YAML and lays out the network. Text is shaped with HarfBuzz and MathJax and converted to outlines, so figures look identical in every viewer.

## License and credits

The code is released under the [KFA Source-Available License 1.0](LICENSE). It is **source-available, not open source**: you can read it, fork it and run it privately, but deploying it, modifying it and commercial use need written permission.

Third-party software, data and media are credited in [THIRD_PARTY.md](THIRD_PARTY.md).

---

© 2026 Kiarash Farajzadehahary.

Made with ❤️ for scientists.
