// REDSHIFT // Handcrafted Unity 2D Level Definitions (world space: 16 x 9 units, floor y = 0.8)
using System.Collections.Generic;
using UnityEngine;

namespace Redshift
{
    public struct RectDef { public float x, y, w, h; public bool oneWay; public RectDef(float x, float y, float w, float h, bool oneWay = false) { this.x = x; this.y = y; this.w = w; this.h = h; this.oneWay = oneWay; } }
    public struct LaserDef { public float x, y, h, period, offset, onRatio; public LaserDef(float x, float y, float h, float period, float offset, float onRatio) { this.x = x; this.y = y; this.h = h; this.period = period; this.offset = offset; this.onRatio = onRatio; } }
    public struct EnemyDef { public string type; public float x, y, minX, maxX; public int dir; public EnemyDef(string type, float x, float y, int dir = -1, float minX = -1, float maxX = -1) { this.type = type; this.x = x; this.y = y; this.dir = dir; this.minX = minX < 0 ? x - 1.2f : minX; this.maxX = maxX < 0 ? x + 1.2f : maxX; } }
    public struct PropDef { public string type; public float x, y; public PropDef(string type, float x, float y) { this.type = type; this.x = x; this.y = y; } }
    public struct SignDef { public string text; public float x, y; public Color color; public SignDef(string text, float x, float y, Color c) { this.text = text; this.x = x; this.y = y; color = c; } }

    public class LevelData
    {
        public string id, tape, title, track, rain, clearMsg;
        public LevelTheme theme;
        public bool hub, bossRoom;
        public Vector2 spawn;
        public List<RectDef> solids = new List<RectDef>();
        public List<RectDef> doors = new List<RectDef>();
        public List<RectDef> glass = new List<RectDef>();
        public List<LaserDef> lasers = new List<LaserDef>();
        public List<Vector2> barrels = new List<Vector2>();
        public List<PropDef> props = new List<PropDef>();
        public List<EnemyDef> enemies = new List<EnemyDef>();
        public List<SignDef> signs = new List<SignDef>();
        public Rect exitZone;
    }

    public static class LevelDefinitions
    {
        // Playfield coordinates: x in [0..16], y in [0..9], floor top at y = 0.9
        public const float W = 16f;
        public const float H = 9f;
        public const float FLOOR_Y = 0.9f;

        private static List<RectDef> Frame(bool openRight = false)
        {
            var s = new List<RectDef>
            {
                new RectDef(0f, 0f, W, FLOOR_Y),         // floor
                new RectDef(0f, 8.6f, W, 0.4f),          // ceiling
                new RectDef(0f, 0f, 0.35f, H)            // left wall
            };
            if (!openRight) s.Add(new RectDef(W - 0.35f, 0f, 0.35f, H));
            else s.Add(new RectDef(W - 0.35f, 2.8f, 0.35f, H - 2.8f));
            return s;
        }

        public static LevelData Get(string id)
        {
            var l = new LevelData { id = id, clearMsg = "YES. THAT SHOULD WORK." };
            switch (id)
            {
                case "tape01_a":
                    l.tape = "TAPE 01 // NEON TRANSIT"; l.title = "PLATFORM A";
                    l.theme = LevelTheme.Transit; l.track = "nightline"; l.rain = "heavy";
                    l.spawn = new Vector2(1.2f, FLOOR_Y + 0.05f);
                    l.solids = Frame(true);
                    l.solids.Add(new RectDef(5.9f, 3.4f, 0.35f, 5.2f));
                    l.solids.Add(new RectDef(11.3f, FLOOR_Y, 0.35f, 2.0f));
                    l.solids.Add(new RectDef(2.2f, 2.3f, 2.4f, 0.16f, true));
                    l.solids.Add(new RectDef(6.8f, 2.3f, 2.7f, 0.16f, true));
                    l.solids.Add(new RectDef(9.5f, 3.6f, 3.0f, 0.16f, true));
                    l.solids.Add(new RectDef(12.6f, 2.5f, 2.4f, 0.16f, true));
                    l.doors.Add(new RectDef(5.98f, FLOOR_Y, 0.2f, 1.15f));
                    l.glass.Add(new RectDef(8.6f, 2.46f, 0.14f, 2.6f));
                    l.barrels.Add(new Vector2(8.2f, FLOOR_Y));
                    l.props.Add(new PropDef("bottle", 3.1f, 2.6f));
                    l.props.Add(new PropDef("knife", 10.4f, 3.9f));
                    l.signs.Add(new SignDef("LINE 09", 2.4f, 6.8f, Palette.RimCyan));
                    l.signs.Add(new SignDef("NEW HALCYON", 8.0f, 7.2f, Palette.SodiumAmber));
                    l.enemies.Add(new EnemyDef("grunt",  4.2f, FLOOR_Y, -1, 3.2f, 5.4f));
                    l.enemies.Add(new EnemyDef("gunner", 7.6f, FLOOR_Y, -1, 6.6f, 9.2f));
                    l.enemies.Add(new EnemyDef("grunt",  10.8f,3.76f,   -1, 9.8f, 12.1f));
                    l.enemies.Add(new EnemyDef("gunner", 13.0f,FLOOR_Y, -1, 12.1f, 14.8f));
                    l.exitZone = new Rect(15.0f, FLOOR_Y, 1.0f, 2.0f);
                    return l;

                case "tape01_b":
                    l.tape = "TAPE 01 // NEON TRANSIT"; l.title = "MAINTENANCE DECK";
                    l.theme = LevelTheme.Transit; l.track = "nightline"; l.rain = "light"; l.clearMsg = "COURIER CORNERED.";
                    l.spawn = new Vector2(1.1f, FLOOR_Y + 0.05f);
                    l.solids = Frame(true);
                    l.solids.Add(new RectDef(4.0f, 3.6f, 4.0f, 0.30f));
                    l.solids.Add(new RectDef(9.8f, 3.6f, 4.2f, 0.30f));
                    l.solids.Add(new RectDef(1.6f, 2.3f, 2.2f, 0.16f, true));
                    l.solids.Add(new RectDef(7.9f, 3.6f, 2.0f, 0.16f, true));
                    l.solids.Add(new RectDef(12.0f, 2.3f, 2.2f, 0.16f, true));
                    l.doors.Add(new RectDef(7.8f, FLOOR_Y, 0.2f, 1.15f));
                    l.lasers.Add(new LaserDef(8.9f, FLOOR_Y, 2.65f, 2.8f, 0.2f, 0.55f));
                    l.barrels.Add(new Vector2(5.4f, FLOOR_Y));
                    l.props.Add(new PropDef("cleaver", 2.4f, 2.6f));
                    l.enemies.Add(new EnemyDef("gunner",  4.8f, FLOOR_Y, -1, 3.6f, 6.6f));
                    l.enemies.Add(new EnemyDef("shield",  6.4f, 3.9f,    -1, 4.5f, 7.6f));
                    l.enemies.Add(new EnemyDef("grunt",   10.5f,FLOOR_Y, -1, 9.5f, 12.6f));
                    l.enemies.Add(new EnemyDef("shotgun", 12.5f,3.9f,    -1, 10.4f, 13.5f));
                    l.enemies.Add(new EnemyDef("gunner",  14.0f,FLOOR_Y, -1, 12.5f, 14.9f));
                    l.exitZone = new Rect(15.0f, FLOOR_Y, 1.0f, 2.0f);
                    return l;

                case "apt4b":
                    l.tape = "APT 4B // RAIN"; l.title = "HOME — 01:17 AM";
                    l.theme = LevelTheme.Apt4B; l.track = "rain"; l.rain = "heavy"; l.hub = true;
                    l.spawn = new Vector2(3.2f, FLOOR_Y + 0.05f);
                    l.solids = Frame(false);
                    l.signs.Add(new SignDef("LAUNDRY 24H", 2.6f, 6.5f, Palette.ArcadeMagenta));
                    l.signs.Add(new SignDef("UNIT 4A", 12.9f, 4.3f, Palette.SodiumAmber));
                    return l;

                case "tape02_a":
                    l.tape = "TAPE 02 // GLASS ARCADE"; l.title = "CHINATOWN ROOFTOPS";
                    l.theme = LevelTheme.Arcade; l.track = "arcade"; l.rain = "heavy"; l.clearMsg = "SIGNAL LOCATED.";
                    l.spawn = new Vector2(1.2f, FLOOR_Y + 0.05f);
                    l.solids = Frame(true);
                    l.solids.Add(new RectDef(3.2f, 2.4f, 3.0f, 0.16f, true));
                    l.solids.Add(new RectDef(7.4f, 3.5f, 3.0f, 0.16f, true));
                    l.solids.Add(new RectDef(11.4f, 2.5f, 3.0f, 0.16f, true));
                    l.glass.Add(new RectDef(8.8f, 3.66f, 0.14f, 2.2f));
                    l.barrels.Add(new Vector2(6.5f, FLOOR_Y));
                    l.props.Add(new PropDef("bottle", 4.0f, 2.7f));
                    l.signs.Add(new SignDef("STARLIGHT", 3.0f, 6.8f, Palette.ArcadeMagenta));
                    l.signs.Add(new SignDef("NOCTURNE", 9.6f, 7.2f, Palette.ArcadeMint));
                    l.enemies.Add(new EnemyDef("gunner",   5.8f, FLOOR_Y, -1, 4.5f, 7.2f));
                    l.enemies.Add(new EnemyDef("assassin", 8.0f, 3.66f,   -1, 7.6f, 10.1f));
                    l.enemies.Add(new EnemyDef("shotgun",  10.8f,FLOOR_Y, -1, 9.6f, 12.2f));
                    l.enemies.Add(new EnemyDef("gunner",   12.8f,2.66f,   -1, 11.7f, 14.1f));
                    l.enemies.Add(new EnemyDef("grunt",    14.0f,FLOOR_Y, -1, 12.8f, 14.9f));
                    l.exitZone = new Rect(15.0f, FLOOR_Y, 1.0f, 2.0f);
                    return l;

                case "tape02_b":
                    l.tape = "TAPE 02 // GLASS ARCADE"; l.title = "CRT HALL";
                    l.theme = LevelTheme.Arcade; l.track = "arcade"; l.rain = "indoor"; l.clearMsg = "BROADCAST INTERCEPTED.";
                    l.spawn = new Vector2(1.1f, FLOOR_Y + 0.05f);
                    l.solids = Frame(true);
                    l.solids.Add(new RectDef(4.8f, 2.8f, 0.32f, 2.6f));
                    l.solids.Add(new RectDef(1.6f, 2.3f, 2.6f, 0.16f, true));
                    l.solids.Add(new RectDef(5.6f, 2.6f, 3.1f, 0.16f, true));
                    l.solids.Add(new RectDef(8.2f, 3.9f, 2.4f, 0.16f, true));
                    l.solids.Add(new RectDef(11.6f, 2.6f, 2.8f, 0.16f, true));
                    l.doors.Add(new RectDef(4.85f, FLOOR_Y, 0.2f, 1.15f));
                    l.lasers.Add(new LaserDef(9.4f, FLOOR_Y, 2.95f, 2.4f, 0.0f, 0.52f));
                    l.barrels.Add(new Vector2(6.8f, FLOOR_Y));
                    l.barrels.Add(new Vector2(13.2f, FLOOR_Y));
                    l.props.Add(new PropDef("cleaver", 2.8f, 2.6f));
                    l.signs.Add(new SignDef("INSERT COIN", 3.0f, 6.8f, Palette.ArcadeMint));
                    l.signs.Add(new SignDef("ON AIR", 12.8f, 6.9f, Palette.BloodCrimson));
                    l.enemies.Add(new EnemyDef("shield",   6.0f, FLOOR_Y, -1, 5.2f, 7.6f));
                    l.enemies.Add(new EnemyDef("gunner",   7.2f, 2.76f,   -1, 5.8f, 8.5f));
                    l.enemies.Add(new EnemyDef("assassin", 9.4f, 4.06f,   -1, 8.4f, 10.4f));
                    l.enemies.Add(new EnemyDef("shotgun",  11.8f,FLOOR_Y, -1, 10.6f, 14.0f));
                    l.enemies.Add(new EnemyDef("gunner",   13.2f,2.76f,   -1, 11.8f, 14.2f));
                    l.exitZone = new Rect(15.0f, FLOOR_Y, 1.0f, 2.0f);
                    return l;

                case "tape03_a":
                    l.tape = "TAPE 03 // COLD STORAGE"; l.title = "FREEZER WING — PIER 7";
                    l.theme = LevelTheme.Storage; l.track = "redward"; l.rain = "none"; l.clearMsg = "LEDGER ROOM AHEAD.";
                    l.spawn = new Vector2(1.1f, FLOOR_Y + 0.05f);
                    l.solids = Frame(true);
                    l.solids.Add(new RectDef(5.8f, FLOOR_Y, 0.32f, 4.2f));
                    l.solids.Add(new RectDef(8.0f, 5.0f, 0.32f, 3.6f));
                    l.solids.Add(new RectDef(8.0f, 2.8f, 0.32f, 1.4f));
                    l.solids.Add(new RectDef(8.3f, 4.2f, 3.6f, 0.28f));
                    l.solids.Add(new RectDef(1.8f, 2.3f, 2.4f, 0.16f, true));
                    l.solids.Add(new RectDef(3.2f, 3.7f, 2.4f, 0.16f, true));
                    l.solids.Add(new RectDef(6.1f, 2.5f, 1.9f, 0.16f, true));
                    l.solids.Add(new RectDef(6.1f, 4.1f, 1.9f, 0.16f, true));
                    l.solids.Add(new RectDef(12.2f, 2.8f, 2.4f, 0.16f, true));
                    l.lasers.Add(new LaserDef(9.2f, FLOOR_Y, 3.3f, 2.2f, 0.4f, 0.55f));
                    l.barrels.Add(new Vector2(4.1f, FLOOR_Y));
                    l.barrels.Add(new Vector2(10.6f, 4.48f));
                    l.props.Add(new PropDef("cleaver", 2.5f, 2.6f));
                    l.signs.Add(new SignDef("-18 C", 2.8f, 7.1f, Palette.FreezerBlue));
                    l.signs.Add(new SignDef("BIO-VAULT 07", 10.6f, 7.3f, Palette.BloodCrimson));
                    l.enemies.Add(new EnemyDef("shield",   3.6f, FLOOR_Y, -1, 2.4f, 5.2f));
                    l.enemies.Add(new EnemyDef("gunner",   4.5f, 3.86f,   -1, 3.4f, 5.4f));
                    l.enemies.Add(new EnemyDef("grunt",    7.0f, FLOOR_Y, -1, 6.2f, 7.8f));
                    l.enemies.Add(new EnemyDef("assassin", 9.6f, 4.48f,   -1, 8.6f, 11.4f));
                    l.enemies.Add(new EnemyDef("shotgun",  11.0f,FLOOR_Y, -1, 9.8f, 12.2f));
                    l.enemies.Add(new EnemyDef("sniper",   13.8f,2.96f,   -1, 12.4f, 14.4f));
                    l.exitZone = new Rect(15.0f, FLOOR_Y, 1.0f, 2.0f);
                    return l;

                case "tape03_boss":
                    l.tape = "TAPE 03 // BOSS DUEL"; l.title = "COLD STORAGE — ROUX";
                    l.theme = LevelTheme.Storage; l.track = "redward"; l.rain = "none"; l.bossRoom = true; l.clearMsg = "MASK SHATTERED.";
                    l.spawn = new Vector2(1.8f, FLOOR_Y + 0.05f);
                    l.solids = Frame(false);
                    l.solids.Add(new RectDef(2.2f, 2.6f, 2.8f, 0.16f, true));
                    l.solids.Add(new RectDef(6.6f, 3.7f, 2.8f, 0.16f, true));
                    l.solids.Add(new RectDef(11.0f, 2.6f, 2.8f, 0.16f, true));
                    l.props.Add(new PropDef("cleaver", 3.6f, 2.9f));
                    l.props.Add(new PropDef("knife", 8.0f, 4.0f));
                    l.props.Add(new PropDef("cleaver", 12.4f, 2.9f));
                    l.signs.Add(new SignDef("CONTAINMENT 04", 8.0f, 7.0f, Palette.BloodCrimson));
                    l.enemies.Add(new EnemyDef("boss_roux", 13.0f, FLOOR_Y, -1));
                    return l;

                case "tape04_a":
                    l.tape = "TAPE 04 // ORCHID ROOF"; l.title = "GLASS CONSERVATORY";
                    l.theme = LevelTheme.Orchid; l.track = "orchid"; l.rain = "heavy"; l.clearMsg = "ELENA IS WAITING.";
                    l.spawn = new Vector2(1.1f, FLOOR_Y + 0.05f);
                    l.solids = Frame(true);
                    l.solids.Add(new RectDef(5.2f, FLOOR_Y, 0.32f, 2.4f));
                    l.solids.Add(new RectDef(9.5f, FLOOR_Y, 0.32f, 3.6f));
                    l.solids.Add(new RectDef(1.8f, 2.4f, 2.6f, 0.16f, true));
                    l.solids.Add(new RectDef(5.8f, 3.1f, 3.2f, 0.16f, true));
                    l.solids.Add(new RectDef(7.0f, 4.8f, 2.6f, 0.16f, true));
                    l.solids.Add(new RectDef(11.4f, 4.6f, 3.2f, 0.16f, true));
                    l.glass.Add(new RectDef(5.3f, 3.3f, 0.14f, 4.6f));
                    l.glass.Add(new RectDef(9.6f, 4.5f, 0.14f, 3.6f));
                    l.lasers.Add(new LaserDef(7.3f, FLOOR_Y, 2.2f, 2.1f, 0.0f, 0.50f));
                    l.barrels.Add(new Vector2(8.0f, FLOOR_Y));
                    l.barrels.Add(new Vector2(11.8f, FLOOR_Y));
                    l.props.Add(new PropDef("knife", 3.6f, 2.7f));
                    l.signs.Add(new SignDef("ORCHID WING", 3.0f, 6.9f, Palette.OrchidViolet));
                    l.enemies.Add(new EnemyDef("gunner",   4.0f, FLOOR_Y, -1, 2.8f, 5.0f));
                    l.enemies.Add(new EnemyDef("assassin", 7.0f, 3.26f,   -1, 6.0f, 8.8f));
                    l.enemies.Add(new EnemyDef("sniper",   8.6f, 4.96f,   -1, 7.4f, 9.4f));
                    l.enemies.Add(new EnemyDef("shotgun",  11.0f,FLOOR_Y, -1, 10.0f, 13.0f));
                    l.enemies.Add(new EnemyDef("sniper",   13.8f,4.76f,   -1, 11.8f, 14.3f));
                    l.exitZone = new Rect(15.0f, FLOOR_Y, 1.0f, 2.0f);
                    return l;

                case "tape05_a":
                    l.tape = "TAPE 05 // ZERO HOUR"; l.title = "MERCER CLINIC LOBBY";
                    l.theme = LevelTheme.Clinic; l.track = "zerohour"; l.rain = "light"; l.clearMsg = "DR. MERCER AWAITS.";
                    l.spawn = new Vector2(1.1f, FLOOR_Y + 0.05f);
                    l.solids = Frame(true);
                    l.solids.Add(new RectDef(5.2f, 3.6f, 0.32f, 5.0f));
                    l.solids.Add(new RectDef(10.2f, 3.6f, 0.32f, 5.0f));
                    l.solids.Add(new RectDef(2.0f, 2.5f, 2.6f, 0.16f, true));
                    l.solids.Add(new RectDef(6.0f, 2.5f, 3.4f, 0.16f, true));
                    l.solids.Add(new RectDef(6.2f, 4.1f, 3.2f, 0.16f, true));
                    l.solids.Add(new RectDef(11.4f, 2.5f, 3.0f, 0.16f, true));
                    l.doors.Add(new RectDef(5.25f, FLOOR_Y, 0.2f, 1.15f));
                    l.doors.Add(new RectDef(10.25f, FLOOR_Y, 0.2f, 1.15f));
                    l.lasers.Add(new LaserDef(9.2f, FLOOR_Y, 3.2f, 2.0f, 0.1f, 0.48f));
                    l.barrels.Add(new Vector2(7.2f, FLOOR_Y));
                    l.barrels.Add(new Vector2(12.6f, FLOOR_Y));
                    l.props.Add(new PropDef("vial", 3.2f, 2.8f));
                    l.props.Add(new PropDef("knife", 7.8f, 4.4f));
                    l.signs.Add(new SignDef("SOLSTICE", 2.8f, 7.0f, Palette.ClinicRed));
                    l.signs.Add(new SignDef("ARCHIVE", 13.0f, 7.0f, Palette.ClinicRed));
                    l.enemies.Add(new EnemyDef("shield",   4.2f, FLOOR_Y, -1, 3.2f, 5.0f));
                    l.enemies.Add(new EnemyDef("assassin", 6.6f, 2.66f,   -1, 6.2f, 9.2f));
                    l.enemies.Add(new EnemyDef("shotgun",  8.5f, FLOOR_Y, -1, 6.4f, 9.8f));
                    l.enemies.Add(new EnemyDef("sniper",   8.6f, 4.26f,   -1, 6.6f, 9.2f));
                    l.enemies.Add(new EnemyDef("assassin", 12.0f,FLOOR_Y, -1, 10.8f, 14.2f));
                    l.enemies.Add(new EnemyDef("shield",   13.6f,FLOOR_Y, -1, 12.0f, 14.8f));
                    l.exitZone = new Rect(15.0f, FLOOR_Y, 1.0f, 2.0f);
                    return l;

                case "tape05_boss":
                default:
                    l.tape = "TAPE 05 // FINAL BOSS"; l.title = "THE ARCHIVIST — DR. MERCER";
                    l.theme = LevelTheme.Clinic; l.track = "zerohour"; l.rain = "light"; l.bossRoom = true; l.clearMsg = "LOOP SHATTERED.";
                    l.spawn = new Vector2(1.6f, FLOOR_Y + 0.05f);
                    l.solids = Frame(false);
                    l.solids.Add(new RectDef(2.0f, 2.7f, 2.8f, 0.16f, true));
                    l.solids.Add(new RectDef(6.5f, 4.0f, 3.0f, 0.16f, true));
                    l.solids.Add(new RectDef(11.2f, 2.7f, 2.8f, 0.16f, true));
                    l.props.Add(new PropDef("vial", 3.4f, 3.0f));
                    l.props.Add(new PropDef("knife", 8.0f, 4.3f));
                    l.props.Add(new PropDef("vial", 12.6f, 3.0f));
                    l.signs.Add(new SignDef("CASE SL-09", 8.0f, 6.2f, Palette.ClinicRed));
                    l.enemies.Add(new EnemyDef("boss_mercer", 13.4f, FLOOR_Y, -1));
                    return l;
            }
        }
    }
}
