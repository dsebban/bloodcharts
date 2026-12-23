//! Prints every glyph's outline as Chrome hints it: skrifa's auto-hinter in light mode, the settings Skia asks for.
//!     cargo run --release -- FONT.ttf GLYPH... > outlines.txt
//! Each line is a glyph, a size and the path's points in 64ths of a pixel, y up.
use skrifa::instance::{LocationRef, Size};
use skrifa::outline::{DrawSettings, Engine, HintingInstance, HintingOptions, OutlinePen, SmoothMode, Target};
use skrifa::{FontRef, GlyphId, MetadataProvider};
use std::fmt::Write;

struct Dots(String);

impl Dots {
    fn dot(&mut self, x: f32, y: f32) {
        write!(self.0, " {} {}", x * 64.0, y * 64.0).unwrap();
    }
}

impl OutlinePen for Dots {
    fn move_to(&mut self, x: f32, y: f32) {
        self.0.push_str(" M");
        self.dot(x, y);
    }
    fn line_to(&mut self, x: f32, y: f32) {
        self.0.push_str(" L");
        self.dot(x, y);
    }
    fn quad_to(&mut self, cx: f32, cy: f32, x: f32, y: f32) {
        self.0.push_str(" Q");
        self.dot(cx, cy);
        self.dot(x, y);
    }
    fn curve_to(&mut self, _: f32, _: f32, _: f32, _: f32, _: f32, _: f32) {
        panic!("cubic curves are not TrueType");
    }
    fn close(&mut self) {}
}

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let data = std::fs::read(&args[0]).unwrap();
    let font = FontRef::new(&data).unwrap();
    let outlines = font.outline_glyphs();
    for size in 8..=24 {
        let options = HintingOptions {
            engine: Engine::Auto(None),
            target: Target::Smooth { mode: SmoothMode::Light, symmetric_rendering: true, preserve_linear_metrics: false },
        };
        let hinter = HintingInstance::new(&outlines, Size::new(size as f32), LocationRef::default(), options).unwrap();
        for id in &args[1..] {
            let mut dots = Dots(String::new());
            if let Some(glyph) = outlines.get(GlyphId::new(id.parse().unwrap())) {
                glyph.draw(DrawSettings::hinted(&hinter, false), &mut dots).unwrap();
            }
            println!("{id} {size}{}", dots.0);
        }
    }
}
