// REDSHIFT // v2.5 Unity Physics Extras: Destructible Crates, Verlet Power Cables & True 1.0x Real-Speed VHS Replay
using System.Collections.Generic;
using UnityEngine;

namespace Redshift
{
    // Destructible wooden crate with splinter burst + optional SL-09 chrono refill!
    public class CrateProp2D : MonoBehaviour
    {
        public Rect Bounds;
        public bool Alive = true;
        public bool ChronoDrop;
        private GameManager _gm;

        public void Init(Vector2 bottomCenter, bool chronoDrop, GameManager gm)
        {
            _gm = gm; ChronoDrop = chronoDrop;
            Bounds = new Rect(bottomCenter.x - 0.34f, bottomCenter.y, 0.68f, 0.64f);
            transform.position = new Vector3(bottomCenter.x, bottomCenter.y + 0.32f, 0);
            var wood = gm.MakeRect("Wood", 0, 0, 0.68f, 0.64f, Palette.Hex("#6E492C"), 2);
            wood.transform.SetParent(transform, false); wood.transform.localPosition = Vector3.zero;
            var rim = gm.MakeRect("CrateTrim", 0, 0, 0.72f, 0.08f, chronoDrop ? Palette.RimCyan : Palette.SodiumAmber, 3);
            rim.transform.SetParent(transform, false); rim.transform.localPosition = new Vector3(0, 0.28f, 0);
        }

        public void Smash(float dir)
        {
            if (!Alive) return;
            Alive = false;
            DarksynthAudio.Instance?.PlaySfx("door");
            _gm.AddShake(0.14f);
            Vector2 c = Bounds.center;
            for (int i = 0; i < 8; i++)
            {
                var sp = _gm.MakeRect("Splinter", c.x, c.y, 0.28f, 0.09f, Palette.Hex("#8B5D38"), 6);
                var db = sp.AddComponent<PhysicsDebris2D>();
                db.Init(new Vector2(dir * Random.Range(2f, 6.5f) + Random.Range(-1.5f, 1.5f), Random.Range(2f, 5.5f)),
                    Random.Range(-720f, 720f), 0.05f, _gm, false, false, -1f);
            }
            if (ChronoDrop)
            {
                _gm.Chrono = Mathf.Min(100f, _gm.Chrono + 40f);
                _gm.SpawnFloatingText(c + Vector2.up * 0.4f, "+40% SL-09", Palette.RimCyan);
            }
            _gm.AlertNearby(c, 6f);
            gameObject.SetActive(false);
        }
    }

    // Multi-node Verlet sagging power cable that whips & sparks when Kai dashes or blasts past!
    public class VerletCable2D : MonoBehaviour
    {
        private struct Node { public Vector2 p, o; public bool pin; }
        private Node[] _nodes;
        private float _rest;
        private LineRenderer _lr;

        public void Init(Vector2 a, Vector2 b, float sag = 0.85f, int segs = 10)
        {
            _nodes = new Node[segs + 1];
            for (int i = 0; i <= segs; i++)
            {
                float t = (float)i / segs;
                Vector2 pt = Vector2.Lerp(a, b, t) + Vector2.down * (Mathf.Sin(t * Mathf.PI) * sag);
                _nodes[i] = new Node { p = pt, o = pt, pin = i == 0 || i == segs };
            }
            _rest = Vector2.Distance(a, b) / segs * 1.06f;
            _lr = gameObject.AddComponent<LineRenderer>();
            _lr.positionCount = _nodes.Length;
            _lr.startWidth = 0.035f; _lr.endWidth = 0.035f;
            _lr.material = new Material(Shader.Find("Sprites/Default"));
            _lr.startColor = Palette.SlateEdge; _lr.endColor = Palette.SlateEdge;
            _lr.sortingOrder = -3;
        }

        public void Whip(Vector2 pos, float force, float radius = 2.6f)
        {
            for (int i = 0; i < _nodes.Length; i++)
            {
                if (_nodes[i].pin) continue;
                float d = Vector2.Distance(pos, _nodes[i].p);
                if (d < radius) _nodes[i].o.x -= force * (1f - d / radius) * 0.06f;
            }
        }

        private void Update()
        {
            float dt = Time.deltaTime;
            for (int i = 0; i < _nodes.Length; i++)
            {
                if (_nodes[i].pin) continue;
                Vector2 v = (_nodes[i].p - _nodes[i].o) * 0.985f;
                _nodes[i].o = _nodes[i].p;
                _nodes[i].p += v + Vector2.down * (9.5f * dt * dt);
            }
            for (int iter = 0; iter < 4; iter++)
            {
                for (int i = 0; i < _nodes.Length - 1; i++)
                {
                    Vector2 d = _nodes[i + 1].p - _nodes[i].p;
                    float len = Mathf.Max(0.0001f, d.magnitude);
                    float diff = (len - _rest) / len;
                    if (!_nodes[i].pin && !_nodes[i + 1].pin) { _nodes[i].p += d * (diff * 0.5f); _nodes[i + 1].p -= d * (diff * 0.5f); }
                    else if (_nodes[i].pin && !_nodes[i + 1].pin) _nodes[i + 1].p -= d * diff;
                    else if (!_nodes[i].pin && _nodes[i + 1].pin) _nodes[i].p += d * diff;
                }
            }
            for (int i = 0; i < _nodes.Length; i++) _lr.SetPosition(i, _nodes[i].p);
        }
    }

    // Lightweight 1.0x Real-Speed VHS Replay Recorder (strips out slow-mo dilation!)
    public class ReplayVHS2D
    {
        public struct FrameSnap { public Vector2 playerPos; public int facing; public float t; }
        public readonly List<FrameSnap> Frames = new List<FrameSnap>(1800);
        private float _accum, _simTime;

        public void Reset() { Frames.Clear(); _accum = 0f; _simTime = 0f; }

        public void Record(float worldDt, PlayerController2D p)
        {
            if (p == null) return;
            _simTime += worldDt; _accum += worldDt;
            if (_accum < 1f / 30f) return;
            _accum -= 1f / 30f;
            if (Frames.Count > 2400) Frames.RemoveAt(0);
            Frames.Add(new FrameSnap { playerPos = p.Pos, facing = p.Facing, t = _simTime });
        }
    }
}
