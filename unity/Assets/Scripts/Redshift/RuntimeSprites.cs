// REDSHIFT // Procedural Crisp Neo-Noir Sprites (zero external image dependencies)
using System.Collections.Generic;
using UnityEngine;

namespace Redshift
{
    public static class RuntimeSprites
    {
        private static Sprite _white;
        private static Sprite _circle;
        private static Sprite _glow;
        private static Sprite _slashArc;
        private static Sprite _crane;
        private static Material _lineMat;
        private static readonly Dictionary<string, Sprite> _cache = new Dictionary<string, Sprite>();

        public static Material LineMaterial
        {
            get
            {
                if (_lineMat != null) return _lineMat;
                var sh = Shader.Find("Sprites/Default")
                      ?? Shader.Find("Universal Render Pipeline/2D/Sprite-Unlit-Default")
                      ?? Shader.Find("UI/Default")
                      ?? Shader.Find("Unlit/Color");
                if (sh != null)
                {
                    _lineMat = new Material(sh);
                }
                else
                {
                    var rp = UnityEngine.Rendering.GraphicsSettings.currentRenderPipeline;
                    if (rp != null && rp.default2DMaterial != null) _lineMat = new Material(rp.default2DMaterial);
                    else if (rp != null && rp.defaultMaterial != null) _lineMat = new Material(rp.defaultMaterial);
                }
                return _lineMat;
            }
        }

        public static Sprite White
        {
            get
            {
                if (_white != null) return _white;
                var tex = new Texture2D(4, 4, TextureFormat.RGBA32, false);
                tex.filterMode = FilterMode.Point;
                var cols = new Color[16];
                for (int i = 0; i < cols.Length; i++) cols[i] = Palette.PureWhite;
                tex.SetPixels(cols);
                tex.Apply();
                _white = Sprite.Create(tex, new Rect(0, 0, 4, 4), new Vector2(0.5f, 0.5f), 4f);
                return _white;
            }
        }

        public static Sprite Circle
        {
            get
            {
                if (_circle != null) return _circle;
                const int s = 64;
                var tex = new Texture2D(s, s, TextureFormat.RGBA32, false);
                tex.filterMode = FilterMode.Bilinear;
                float r = s * 0.48f;
                Vector2 c = new Vector2(s * 0.5f, s * 0.5f);
                for (int y = 0; y < s; y++)
                for (int x = 0; x < s; x++)
                {
                    float d = Vector2.Distance(new Vector2(x, y), c);
                    float a = Mathf.Clamp01((r - d) * 0.8f);
                    tex.SetPixel(x, y, new Color(1, 1, 1, a));
                }
                tex.Apply();
                _circle = Sprite.Create(tex, new Rect(0, 0, s, s), new Vector2(0.5f, 0.5f), s);
                return _circle;
            }
        }

        public static Sprite SoftGlow
        {
            get
            {
                if (_glow != null) return _glow;
                const int s = 128;
                var tex = new Texture2D(s, s, TextureFormat.RGBA32, false);
                tex.filterMode = FilterMode.Bilinear;
                Vector2 c = new Vector2(s * 0.5f, s * 0.5f);
                for (int y = 0; y < s; y++)
                for (int x = 0; x < s; x++)
                {
                    float d = Vector2.Distance(new Vector2(x, y), c) / (s * 0.5f);
                    float a = Mathf.Pow(Mathf.Clamp01(1f - d), 2.4f);
                    tex.SetPixel(x, y, new Color(1, 1, 1, a));
                }
                tex.Apply();
                _glow = Sprite.Create(tex, new Rect(0, 0, s, s), new Vector2(0.5f, 0.5f), s);
                return _glow;
            }
        }

        public static Sprite SlashArc
        {
            get
            {
                if (_slashArc != null) return _slashArc;
                const int s = 128;
                var tex = new Texture2D(s, s, TextureFormat.RGBA32, false);
                tex.filterMode = FilterMode.Bilinear;
                Vector2 c = new Vector2(s * 0.35f, s * 0.5f);
                for (int y = 0; y < s; y++)
                for (int x = 0; x < s; x++)
                {
                    Vector2 v = new Vector2(x, y) - c;
                    float r = v.magnitude;
                    float ang = Mathf.Atan2(v.y, v.x);
                    if (Mathf.Abs(ang) < 1.15f && r > 32f && r < 60f)
                    {
                        float radial = 1f - Mathf.Abs(r - 48f) / 13f;
                        float edge = 1f - Mathf.Abs(ang) / 1.15f;
                        float a = Mathf.Clamp01(radial * 1.4f) * Mathf.Clamp01(edge * 2.2f);
                        tex.SetPixel(x, y, new Color(1, 1, 1, a));
                    }
                    else tex.SetPixel(x, y, Color.clear);
                }
                tex.Apply();
                _slashArc = Sprite.Create(tex, new Rect(0, 0, s, s), new Vector2(0.35f, 0.5f), 48f);
                return _slashArc;
            }
        }

        public static Sprite PaperCrane
        {
            get
            {
                if (_crane != null) return _crane;
                const int s = 32;
                var tex = new Texture2D(s, s, TextureFormat.RGBA32, false);
                tex.filterMode = FilterMode.Point;
                for (int y = 0; y < s; y++)
                for (int x = 0; x < s; x++)
                    tex.SetPixel(x, y, Color.clear);
                // Crisp yellow origami crane silhouette
                for (int x = 4; x < 28; x++)
                {
                    int bodyTop = 14 - Mathf.Abs(x - 16) / 3;
                    for (int y = 8; y <= bodyTop; y++) tex.SetPixel(x, y, Palette.SodiumAmber);
                }
                for (int i = 0; i < 10; i++) { tex.SetPixel(8 + i, 14 + i, Palette.PaperWhite); tex.SetPixel(23 - i / 2, 14 + i, Palette.SodiumAmber); }
                tex.Apply();
                _crane = Sprite.Create(tex, new Rect(0, 0, s, s), new Vector2(0.5f, 0f), 32f);
                return _crane;
            }
        }

        // Procedural animated-style neo-noir dialogue portrait sprite
        public static Sprite GetPortrait(string speaker)
        {
            if (_cache.TryGetValue(speaker, out Sprite existing) && existing != null) return existing;
            const int w = 96, h = 112;
            var tex = new Texture2D(w, h, TextureFormat.RGBA32, false);
            tex.filterMode = FilterMode.Point;

            Color accent = StoryData.GetSpeakerAccent(speaker);
            Color skin = speaker == "MINA" ? Palette.Hex("#F3D5BE") : Palette.Hex("#DCBAA3");
            Color hair = speaker == "MERCER" ? Palette.Hex("#5E5C64") : speaker == "MINA" ? Palette.Hex("#241724") : Palette.Hex("#0F101B");
            Color coat = speaker == "MERCER" ? Palette.Hex("#DDD7D0") : speaker == "MINA" ? Palette.Hex("#E8BC3E") : speaker == "ELENA" ? Palette.Hex("#2D1A38") : Palette.Hex("#121322");

            for (int y = 0; y < h; y++)
            for (int x = 0; x < w; x++)
            {
                float t = (float)y / h;
                Color bg = Color.Lerp(Palette.WithAlpha(accent, 0.35f), Palette.Abyss, t);
                if (y % 3 == 0) bg *= 0.84f;
                tex.SetPixel(x, y, bg);
            }

            if (speaker == "TAPE")
            {
                FillRect(tex, 12, 28, 72, 48, Palette.Hex("#181022"));
                StrokeRect(tex, 12, 28, 72, 48, Palette.BloodCrimson);
                FillCircle(tex, 32, 54, 11, Palette.RimCyan);
                FillCircle(tex, 64, 54, 11, Palette.RimCyan);
                FillCircle(tex, 32, 54, 5, Palette.Abyss);
                FillCircle(tex, 64, 54, 5, Palette.Abyss);
                FillRect(tex, 26, 34, 44, 6, Palette.SodiumAmber);
            }
            else if (speaker == "ROUX")
            {
                FillRect(tex, 14, 0, 68, 36, Palette.Hex("#1C0C14"));
                FillCircle(tex, 48, 60, 22, Palette.PaperWhite);
                FillRect(tex, 34, 58, 9, 5, Palette.Abyss);
                FillRect(tex, 53, 58, 9, 5, Palette.Abyss);
                for (int i = 0; i < 42; i++) tex.SetPixel(47 + (i % 6 < 3 ? 1 : -1), 40 + i, Palette.BloodCrimson);
            }
            else
            {
                // Shoulders
                for (int y = 0; y < 38; y++)
                {
                    int hw = 38 - y / 3;
                    for (int x = 48 - hw; x <= 48 + hw; x++) tex.SetPixel(x, y, coat);
                }
                if (speaker == "KAI") FillRect(tex, 28, 22, 40, 14, Palette.BloodCrimson);
                if (speaker == "MERCER") FillRect(tex, 38, 12, 20, 26, Palette.Abyss);
                // Neck & angular head
                FillRect(tex, 40, 34, 16, 12, skin * 0.8f);
                FillRect(tex, 30, 46, 36, 36, skin);
                // Dramatic chiaroscuro shadow on right half
                for (int y = 46; y < 82; y++)
                for (int x = 50; x < 66; x++)
                    tex.SetPixel(x, y, Color.Lerp(tex.GetPixel(x, y), Palette.VoidShadow, 0.34f));
                // Hair
                FillRect(tex, 26, 76, 44, 18, hair);
                if (speaker == "MINA" || speaker == "ELENA")
                {
                    FillRect(tex, 24, 38, 8, 44, hair);
                    FillRect(tex, 64, 38, 8, 44, hair);
                }
                // Eyes + accent glint
                FillRect(tex, 34, 62, 10, 5, Palette.Abyss);
                FillRect(tex, 52, 62, 10, 5, Palette.Abyss);
                FillRect(tex, 38, 63, 4, 3, accent);
                FillRect(tex, 56, 63, 4, 3, accent);
                if (speaker == "MERCER")
                {
                    StrokeRect(tex, 32, 60, 14, 9, Palette.SodiumAmber);
                    StrokeRect(tex, 50, 60, 14, 9, Palette.SodiumAmber);
                }
                FillRect(tex, 42, 50, 12, 2, Palette.Hex("#5B3338"));
            }

            StrokeRect(tex, 0, 0, w, h, accent);
            tex.Apply();
            var sp = Sprite.Create(tex, new Rect(0, 0, w, h), new Vector2(0.5f, 0.5f), 100f);
            _cache[speaker] = sp;
            return sp;
        }

        private static void FillRect(Texture2D t, int x0, int y0, int w, int h, Color c)
        {
            for (int y = Mathf.Max(0, y0); y < Mathf.Min(t.height, y0 + h); y++)
            for (int x = Mathf.Max(0, x0); x < Mathf.Min(t.width, x0 + w); x++)
                t.SetPixel(x, y, c);
        }

        private static void StrokeRect(Texture2D t, int x0, int y0, int w, int h, Color c)
        {
            FillRect(t, x0, y0, w, 2, c);
            FillRect(t, x0, y0 + h - 2, w, 2, c);
            FillRect(t, x0, y0, 2, h, c);
            FillRect(t, x0 + w - 2, y0, 2, h, c);
        }

        private static void FillCircle(Texture2D t, int cx, int cy, int r, Color c)
        {
            int r2 = r * r;
            for (int y = Mathf.Max(0, cy - r); y <= Mathf.Min(t.height - 1, cy + r); y++)
            for (int x = Mathf.Max(0, cx - r); x <= Mathf.Min(t.width - 1, cx + r); x++)
            {
                int dx = x - cx, dy = y - cy;
                if (dx * dx + dy * dy <= r2) t.SetPixel(x, y, c);
            }
        }
    }
}
