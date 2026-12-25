// REDSHIFT // v3.0 Unity Procedural Point-Filtered 2D Pixel-Art Sprite Atlas (crisp pixel charm, smooth 60-144 FPS motion!)
using System.Collections.Generic;
using UnityEngine;

namespace Redshift
{
    public static class PixelSpriteAtlas
    {
        private static readonly Dictionary<string, Sprite> _cache = new Dictionary<string, Sprite>();
        private static Sprite _outrunSun;

        private static Sprite Bake(string key, string[] rows, Dictionary<char, Color> pal, float ppu = 20f)
        {
            if (_cache.TryGetValue(key, out Sprite s) && s != null) return s;
            int h = rows.Length;
            int w = rows[0].Length;
            var tex = new Texture2D(w, h, TextureFormat.RGBA32, false);
            tex.filterMode = FilterMode.Point;
            tex.wrapMode = TextureWrapMode.Clamp;

            for (int y = 0; y < h; y++)
            {
                string row = rows[y];
                int ty = h - 1 - y; // flip top-down art string to Unity bottom-up UV!
                for (int x = 0; x < w; x++)
                {
                    char ch = x < row.Length ? row[x] : '.';
                    if (ch != '.' && ch != ' ' && pal.TryGetValue(ch, out Color c)) tex.SetPixel(x, ty, c);
                    else tex.SetPixel(x, ty, Color.clear);
                }
            }
            tex.Apply();
            s = Sprite.Create(tex, new Rect(0, 0, w, h), new Vector2(0.5f, 0f), ppu);
            _cache[key] = s;
            return s;
        }

        private static Dictionary<char, Color> KaiPal => new Dictionary<char, Color>
        {
            ['H'] = Palette.Hex("#111424"), ['h'] = Palette.RimCyan,
            ['S'] = Palette.Hex("#F0CDB6"), ['s'] = Palette.Hex("#CFA48E"),
            ['E'] = Palette.RimCyan,        ['R'] = Palette.BloodCrimson,
            ['r'] = Palette.BloodDark,      ['C'] = Palette.Hex("#182034"),
            ['c'] = Palette.Hex("#293654"), ['l'] = Palette.Hex("#48608A"),
            ['B'] = Palette.Hex("#0C0D18"), ['G'] = Palette.SodiumAmber,
            ['W'] = Palette.PureWhite,      ['K'] = Palette.Hex("#87E5FF")
        };

        private static readonly string[] KaiIdle1 = {
            ".......HHHhh........", "......HHHHHHh.......", ".....HHHHHHHhh......", "......SSSSSEs.......",
            "......SSSSSSs.......", ".......RRRRR........", "....rrRRRRRRR.......", "...rrRCCCcCCCl......",
            ".....CCCCccCCCl.....", "....CCCCcccCCCl.....", "....CCCCcGCCCKWW....", "...CCCCccCGGKKWWW...",
            "...CCCcccCCCcC.KW...", "...CCCccCCCCc...K...", "...CCccCCCCCC.......", "....CCcCCCCCC.......",
            "....CCCCcCCC........", "....BBBB.BBBB.......", "....BBB...BBB.......", "....BBB...BBB.......",
            "....BBB...BBBB......", "...BBBB....BBB......", "...BBBB....BBBB.....", "...................."
        };

        private static readonly string[] KaiRun1 = {
            "........HHHhh.......", ".......HHHHHHh......", "......HHHHHHHhh.....", ".......SSSSSEs......",
            ".......SSSSSSs......", ".....rrRRRRR........", "..rrRRRRRRRRc.......", "....CCCCcccCCCl.....",
            "...CCCCccCGGKWW.....", "..CCCCcccCGGKKWWW...", "..CCCcccCCCCCC.KWW..", ".CCCccCCCCCCC...KW..",
            ".CCccCCCCCCCC.......", "..CCCCCCCCCC........", "...BBBB..BBBB.......", "..BBB.....BBBB......",
            ".BBBB......BBBB.....", ".BBB........BBBB....", "BBB..........BBB....", "...................."
        };

        private static readonly string[] KaiRun2 = {
            "........HHHhh.......", ".......HHHHHHh......", "......HHHHHHHhh.....", ".......SSSSSEs......",
            ".......SSSSSSs......", "....rrRRRRRR........", ".rrrRRRRRRRRc.......", "....CCCCcccCCCl.....",
            "...CCCCccCGGKWW.....", "...CCCcccCGGKKWWW...", "..CCCcccCCCCCC.KWW..", "..CCccCCCCCCC...KW..",
            "...CCCCCCCCCC.......", "....BBBBBBBB........", "....BBBB.BBB........", ".....BBB.BBB........",
            "....BBB..BBBB.......", "...BBBB...BBB.......", "...BBB....BBBB......", "...................."
        };

        private static readonly string[] KaiSlash = {
            ".......HHHhh........", "......HHHHHHh.......", ".....HHHHHHHhh......", "......SSSSSEs..WW...",
            "......SSSSSSs.KKWW..", "....rrRRRRRR.KKWW...", "..rrRRRRRRRCcGKW....", "...CCCCCccCCCGW.....",
            "..CCCCCcccCCCc......", "..CCCCccCCCCC.......", ".CCCCccCCCCCC.......", ".CCCccCCCCCC........",
            "..CCCCCCCC..........", "...BBBB.BBBB........", "..BBBB...BBBB.......", "..BBB.....BBBB......",
            ".BBBB......BBBB.....", "...................."
        };

        public static Sprite GetKai(string state)
        {
            switch (state)
            {
                case "run1":  return Bake("kai_run1",  KaiRun1,  KaiPal, 18f);
                case "run2":  return Bake("kai_run2",  KaiRun2,  KaiPal, 18f);
                case "slash": return Bake("kai_slash", KaiSlash, KaiPal, 18f);
                default:      return Bake("kai_idle",  KaiIdle1, KaiPal, 19f);
            }
        }

        public static Sprite GetEnemy(string type)
        {
            Color accent = type == "gunner" ? Palette.SodiumAmber : type == "shotgun" ? Palette.Hex("#FF5D38") :
                           type == "shield" ? Palette.FreezerBlue : type == "sniper" ? Palette.OrchidViolet :
                           type == "assassin" || type == "boss_roux" ? Palette.BloodCrimson :
                           type == "boss_mercer" ? Palette.ClinicRed : Palette.Hex("#FF708E");
            Color coat = type == "boss_mercer" ? Palette.Hex("#F2EDE8") : type == "boss_roux" ? Palette.Hex("#1E0B16") :
                         type == "shield" ? Palette.Hex("#1D364D") : type == "assassin" ? Palette.Hex("#4A0E20") : Palette.Hex("#2F2A44");
            Color skin = type == "boss_roux" ? Palette.PaperWhite : type == "sniper" ? Palette.Hex("#E0D2E8") : Palette.Hex("#E6C6B0");
            Color hair = type == "boss_mercer" ? Palette.Hex("#5E5B64") : Palette.Hex("#1C1826");

            var pal = new Dictionary<char, Color>
            {
                ['H'] = hair, ['h'] = accent, ['S'] = skin, ['M'] = skin, ['E'] = accent,
                ['A'] = accent, ['C'] = coat, ['c'] = Color.Lerp(coat, Palette.PureWhite, 0.2f),
                ['B'] = Palette.Hex("#14121E"), ['W'] = Palette.PureWhite, ['g'] = Palette.Hex("#202836")
            };

            string[] rows;
            if (type == "boss_mercer")
                rows = new[] {
                    ".......hhhhh........", "......HHHHHHH.......", "......SSgggSS.......", "......SSgEgSS.......",
                    "......SSSSSSS.......", "......BBABBB........", "....CCCCBACCCC......", "...CCCCCBACCCCC.....",
                    "..CCCCCcBACCCcCC....", "..CCCCccBACCCcWW....", ".CCCCcccBACCCC.WW...", ".CCCccCCCCCCCC..WW..",
                    ".CCCcCCCCCCCCC...WW.", ".CCcCCCCCCCCCC......", "...BBBBBBBBBB.......", "...BBBB..BBBB.......",
                    "...BBB....BBB.......", "..BBBB....BBBB......", "..BBBB....BBBB......"
                };
            else if (type == "boss_roux")
                rows = new[] {
                    ".......HHHHh........", "......HHHHHHh.......", "......MMAMMM........", "......MEMAME........",
                    "......MMAMMM........", "..AA...AAAA.........", ".AAAACCCcCCCC.......", "AAAACCCCccCCCC.WW...",
                    "..ACCCCcccCCCc.WW...", "...CCCcACCCCC.WW....", "..CCCCcccCCCCWW.....", ".CCCCccCCCCCCW......",
                    ".CCCccCCCCCCC.......", "..CCCCCCCCCC........", "...BBBB.BBBB........", "...BBB...BBB........",
                    "..BBBB...BBBB.......", "..BBBB....BBB......."
                };
            else if (type == "shield")
                rows = new[] {
                    ".......HHHHh........", "......HHHHHHh..AA...", "......MMMMME..AgWA..", "......MMMMMM..AgWA..",
                    ".......AAAA...AgWA..", ".....CCCCcCCC.AgWA..", "....CCCCccCCC.AgWA..", "....CCCcccCCC.AgWA..",
                    "....CCCcACCCC.AgWA..", "....CCCcccCCC.AgWA..", "....CCCCCCCC..AgWA..", "....CCCCCCCC..AgWA..",
                    "....CCCCCCCC..AAAA..", "....BBBB.BBBB.......", "....BBB...BBB.......", "...BBBB...BBBB......",
                    "...BBBB....BBB......"
                };
            else if (type == "gunner" || type == "shotgun" || type == "sniper")
                rows = new[] {
                    ".......HHHHh........", "......HHHHHHh.......", "......MMMMME........", "......SSSSSS........",
                    ".......AAAA.........", ".....CCCCcCCC.......", "....CCCCccCCCgggg...", "....CCCcccCCggggWWW.",
                    "....CCCcACCCCgg.....", "....CCCcccCCC.......", "....CCCCCCCC........", "....CCCCCCCC........",
                    "....CCCCCCCC........", "....BBBB.BBBB.......", "....BBB...BBB.......", "...BBBB...BBBB......",
                    "...BBBB....BBB......"
                };
            else
                rows = new[] {
                    ".......HHHHh........", "......HHHHHHh.......", "......MMMMME........", "......SSSSSS........",
                    ".......AAAA.........", ".....CCCCcCCC.......", "....CCCCccCCCA......", "....CCCcccCCC.WW....",
                    "....CCCcACCCC..WW...", "....CCCcccCCC...WW..", "....CCCCCCCC........", "....CCCCCCCC........",
                    "....CCCCCCCC........", "....BBBB.BBBB.......", "....BBB...BBB.......", "...BBBB...BBBB......",
                    "...BBBB....BBB......"
                };
            return Bake("enemy_" + type, rows, pal, type.StartsWith("boss_") ? 15f : 17f);
        }

        // Retro sliced outrun eclipse sun for the Unity launch screen!
        public static Sprite OutrunSun
        {
            get
            {
                if (_outrunSun != null) return _outrunSun;
                const int s = 128;
                var tex = new Texture2D(s, s, TextureFormat.RGBA32, false);
                tex.filterMode = FilterMode.Point;
                Vector2 c = new Vector2(s * 0.5f, s * 0.5f);
                for (int y = 0; y < s; y++)
                for (int x = 0; x < s; x++)
                {
                    float d = Vector2.Distance(new Vector2(x, y), c);
                    bool slice = y < 58 && ((y / 8) % 2 == 0) && (y % 8 < (6 - y / 12));
                    if (d <= 60f && !slice)
                    {
                        float t = (float)y / s;
                        tex.SetPixel(x, y, Color.Lerp(Palette.BloodCrimson, Palette.SodiumAmber, t));
                    }
                    else tex.SetPixel(x, y, Color.clear);
                }
                tex.Apply();
                _outrunSun = Sprite.Create(tex, new Rect(0, 0, s, s), new Vector2(0.5f, 0.5f), 40f);
                return _outrunSun;
            }
        }
    }
}
