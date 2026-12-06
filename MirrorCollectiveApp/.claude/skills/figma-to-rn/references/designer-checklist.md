# Designer handoff checklist

Share this with design. Each item removes a round of back-and-forth.

1. **One file.** Screens ready for build live in **Dev-Master-File**. Links
   from other files/copies are not built from.
2. **Ready for dev.** Mark finished frames "Ready for dev" in Dev Mode. Anything
   not marked is treated as in progress.
3. **Every state is a frame or variant.** Default, selected, pressed (if
   different), disabled, error, empty, loading — and each step of a flow
   (Q1…Q4). If it isn't drawn, engineering will guess.
4. **Behavior notes on the frame.** Use Dev Mode annotations for things
   pictures can't show: "progress = questions answered ÷ total",
   "NEXT disabled until a choice is made", "back on Q1 returns to intro".
5. **Variables, not raw values.** Every color, type style, spacing and radius is
   bound to a Variable. A new value means a new Variable (tell engineering so
   `tokens.json` is re-exported).
6. **Library components, not detached copies.** Use instances of the library
   component (option chip, button, header, progress bar). Detached or
   redrawn copies look identical but don't map to code.
7. **Full device frames.** Each screen is a 393×852 device frame with its real
   header and nav, so engineering can compare a simulator screenshot directly.
8. **Vectors exportable.** Icons/illustrations are vector layers that export as
   SVG; only photos/textures are raster.
