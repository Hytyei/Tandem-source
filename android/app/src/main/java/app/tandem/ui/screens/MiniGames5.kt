package app.tandem.ui.screens

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.min as minDp
import app.tandem.data.Candles
import app.tandem.data.GlowGrid
import app.tandem.data.TwoGates
import app.tandem.ui.components.FxKind
import app.tandem.ui.components.LocalFx
import app.tandem.ui.theme.T
import app.tandem.ui.theme.Type
import kotlinx.coroutines.delay
import kotlin.math.sin

/*
 * Games added in 2.6.0. All three end on lives, and every moment of them is on a timer, so a round always
 * finishes even if nobody touches the screen. Their rules live in data/GameRules.kt.
 */

private fun lifeDots(n: Int) = "●".repeat(n.coerceAtLeast(0)).ifEmpty { "–" }

/**
 * Waits [ms] of time the screen is actually showing: counted frame by frame, a long gap (the app in the
 * background) as a single short one, so leaving the app never costs a life. [tick] gets the time gone.
 */
private suspend fun playFor(ms: Long, tick: (Long) -> Unit = {}) {
    var gone = 0L
    var last = withFrameMillis { it }
    while (gone < ms) {
        val frame = withFrameMillis { it }
        gone += (frame - last).coerceIn(0L, 50L)
        last = frame
        tick(gone)
    }
}

// ------------------------------------------------------------------ Glow Grid
private enum class GridPhase { Show, Answer, Right, Wrong }

@Composable
internal fun GlowGridGame(seed: Long, onDone: (Int) -> Unit) {
    var round by remember { mutableIntStateOf(0) }
    var attempt by remember { mutableIntStateOf(0) }
    var phase by remember { mutableStateOf(GridPhase.Show) }
    var picked by remember { mutableStateOf(setOf<Int>()) }
    var wrongCell by remember { mutableIntStateOf(-1) }
    var lives by remember { mutableIntStateOf(3) }
    var points by remember { mutableIntStateOf(0) }
    var spent by remember { mutableLongStateOf(0L) }     // how long this answer has taken
    var left by remember { mutableFloatStateOf(1f) }
    val pattern = remember(seed, round, attempt) { GlowGrid.pattern(seed, round, attempt) }
    val side = GlowGrid.side(round)
    val perf = LocalPerf.current
    val fx = LocalFx.current
    val c = T.colors
    val done by rememberUpdatedState(onDone)
    var over by remember { mutableStateOf(false) }

    fun miss(label: String) {
        if (phase != GridPhase.Answer) return
        lives--; perf.miss(); phase = GridPhase.Wrong; fx.burst(FxKind.Bad, label)
    }
    LaunchedEffect(round, attempt, phase) {
        when (phase) {
            GridPhase.Show -> { playFor(GlowGrid.showMs(round)); spent = 0L; left = 1f; phase = GridPhase.Answer }
            GridPhase.Answer -> {
                val limit = GlowGrid.answerMs(round)
                playFor(limit) { spent = it; left = (1f - it.toFloat() / limit).coerceIn(0f, 1f) }
                miss("Too slow")
            }
            GridPhase.Right -> { delay(700); picked = emptySet(); round++; attempt = 0; phase = GridPhase.Show }
            GridPhase.Wrong -> {
                delay(1500)
                if (lives <= 0) { if (!over) { over = true; done(points) } }
                else { picked = emptySet(); wrongCell = -1; attempt++; phase = GridPhase.Show }
            }
        }
    }
    fun tap(i: Int) {
        if (phase != GridPhase.Answer || i in picked) return
        if (i !in pattern) { wrongCell = i; miss("Not that one"); return }
        picked = picked + i
        if (picked.size == pattern.size) {
            val got = 10 * pattern.size + (left * 20).toInt()
            points += got; perf.hit(); perf.react(spent.toInt())
            phase = GridPhase.Right; fx.burstAt(FxKind.Confetti, fx.w / 2f, fx.h * .5f, "+$got")
        } else fx.burst(FxKind.Stars)
    }

    Column(Modifier.fillMaxSize()) {
        RoundHud(points, "Lives", lifeDots(lives), progress = if (phase == GridPhase.Answer) left else null, low = phase == GridPhase.Answer && left < .25f, detail = "round ${round + 1} · ${pattern.size} lights")
        Text(
            when (phase) { GridPhase.Show -> "Watch"; GridPhase.Answer -> "Tap them all"; GridPhase.Right -> "Lovely"; GridPhase.Wrong -> "These were the ones" },
            style = Type.headline, color = c.secondary, modifier = Modifier.fillMaxWidth().padding(top = 8.dp), textAlign = TextAlign.Center,
        )
        BoxWithConstraints(Modifier.weight(1f).fillMaxWidth().padding(20.dp)) {
            val gap = 10.dp
            val cell = minDp((maxWidth - gap * (side - 1)) / side, (maxHeight - gap * (side - 1)) / side)
            Column(Modifier.align(Alignment.Center), verticalArrangement = Arrangement.spacedBy(gap)) {
                repeat(side) { row ->
                    Row(horizontalArrangement = Arrangement.spacedBy(gap)) {
                        repeat(side) { col ->
                            val i = row * side + col
                            val lit = (phase == GridPhase.Show && i in pattern) || i in picked || (phase == GridPhase.Wrong && i in pattern)
                            val bad = i == wrongCell
                            val shape = RoundedCornerShape(16.dp)
                            Box(
                                Modifier.size(cell).clip(shape)
                                    .background(if (bad) Color(0xFFFF7D96).copy(alpha = .6f) else if (lit) c.accent.copy(alpha = .9f) else c.card)
                                    .border(1.dp, if (lit) Color.White.copy(alpha = .5f) else Color.White.copy(alpha = .1f), shape)
                                    .tapAnywhere { tap(i) },
                            )
                        }
                    }
                }
            }
        }
    }
}

// ------------------------------------------------------------------ Two Gates
private enum class GatePhase { Look, Live, Passed, Missed }

private val GATE_COLORS = listOf(Color(0xFFFF8FA3), Color(0xFFFFD58A), Color(0xFF8DE3C0), Color(0xFF9FB4FF))

/** Each light has its own shape as well as its colour: a circle, a diamond, a star and a ring. */
private fun DrawScope.light(kind: Int, c: Offset, r: Float) {
    val col = GATE_COLORS[kind]
    glow(c, r * 2.1f, col, .35f)
    when (kind) {
        0 -> drawCircle(col, r, c)
        1 -> drawPath(Path().apply { moveTo(c.x, c.y - r * 1.2f); lineTo(c.x + r, c.y); lineTo(c.x, c.y + r * 1.2f); lineTo(c.x - r, c.y); close() }, col)
        2 -> drawPath(sparklePath(c, r * 1.35f), col)
        else -> drawCircle(col, r * .85f, c, style = Stroke(r * .42f))
    }
}

@Composable
internal fun TwoGatesGame(seed: Long, onDone: (Int) -> Unit) {
    var i by remember { mutableIntStateOf(0) }
    var phase by remember { mutableStateOf(GatePhase.Look) }
    var lives by remember { mutableIntStateOf(3) }
    var points by remember { mutableIntStateOf(0) }
    var streak by remember { mutableIntStateOf(0) }
    var spent by remember { mutableLongStateOf(0L) }     // how long the light on screen has been waiting
    var left by remember { mutableFloatStateOf(1f) }
    var chose by remember { mutableStateOf<Boolean?>(null) }
    var over by remember { mutableStateOf(false) }
    val gates = TwoGates.gates(seed, i)
    val toLeft = TwoGates.goesLeft(seed, i)
    val kind = if (toLeft) gates.first else gates.second
    val perf = LocalPerf.current
    val fx = LocalFx.current
    val c = T.colors
    val done by rememberUpdatedState(onDone)

    fun miss(label: String) {
        if (phase != GatePhase.Live) return
        lives--; streak = 0; perf.miss(); phase = GatePhase.Missed; fx.burst(FxKind.Bad, label)
    }
    LaunchedEffect(i, phase) {
        when (phase) {
            GatePhase.Look -> { playFor(if (i == 0) 1200L else 1100L); spent = 0L; left = 1f; phase = GatePhase.Live }
            GatePhase.Live -> {
                val limit = TwoGates.limitMs(i)
                playFor(limit) { spent = it; left = (1f - it.toFloat() / limit).coerceIn(0f, 1f) }
                miss("Too slow")
            }
            GatePhase.Passed, GatePhase.Missed -> {
                delay(if (phase == GatePhase.Passed) 220 else 900)
                if (lives <= 0) { if (!over) { over = true; done(points) } }
                else {
                    chose = null
                    val next = i + 1
                    spent = 0L; left = 1f
                    val changed = TwoGates.shifted(seed, next)
                    i = next
                    phase = if (changed) GatePhase.Look else GatePhase.Live
                }
            }
        }
    }
    fun choose(leftGate: Boolean) {
        if (phase != GatePhase.Live) return
        chose = leftGate
        // asked afresh: a tap can land after the next light is in but before the screen has redrawn
        if (leftGate != TwoGates.goesLeft(seed, i)) { miss("Wrong gate"); return }
        streak++
        val got = 6 + (left * 10).toInt() + minOf(streak, 10)
        points += got; perf.hit(); perf.react(spent.toInt())
        phase = GatePhase.Passed; fx.burst(FxKind.Stars, "+$got")
    }

    Column(Modifier.fillMaxSize()) {
        RoundHud(points, "Lives", lifeDots(lives), progress = if (phase == GatePhase.Live) left else null, low = false, detail = if (streak >= 3) "$streak in a row" else "match the gate")
        Text(
            if (phase == GatePhase.Look) (if (i == 0) "Look at the gates" else "The gates changed") else "Tap the side that matches",
            style = Type.headline, color = if (phase == GatePhase.Look) c.accent else c.secondary, modifier = Modifier.fillMaxWidth().padding(top = 8.dp), textAlign = TextAlign.Center,
        )
        Canvas(Modifier.fillMaxWidth().weight(.9f)) {
            if (phase == GatePhase.Live || phase == GatePhase.Missed) {
                val x = when { phase == GatePhase.Missed && chose != null -> if (chose == true) size.width * .3f else size.width * .7f; else -> size.width / 2f }
                light(kind, Offset(x, size.height * .55f), size.minDimension * .13f)
            }
        }
        Row(Modifier.fillMaxWidth().weight(1f).padding(16.dp), horizontalArrangement = Arrangement.spacedBy(16.dp)) {
            listOf(true to gates.first, false to gates.second).forEach { (isLeft, g) ->
                val shape = RoundedCornerShape(28.dp)
                val right = phase == GatePhase.Missed && isLeft == toLeft
                Box(
                    Modifier.weight(1f).fillMaxHeight().clip(shape).background(if (right) c.accent.copy(alpha = .22f) else c.card)
                        .border(if (right) 2.dp else 1.dp, if (right) c.accent else Color.White.copy(alpha = .12f), shape)
                        .tapAnywhere { choose(isLeft) },
                ) { Canvas(Modifier.fillMaxSize()) { light(g, center, size.minDimension * .17f) } }
            }
        }
    }
}

// ------------------------------------------------------------------ Candle Keeper
@Composable
internal fun CandleKeeperGame(seed: Long, onDone: (Int) -> Unit) {
    var levels by remember { mutableStateOf(Candles.start(seed)) }
    var lives by remember { mutableIntStateOf(3) }
    var points by remember { mutableIntStateOf(0) }
    var ms by remember { mutableLongStateOf(0L) }
    var over by remember { mutableStateOf(false) }
    val perf = LocalPerf.current
    val fx = LocalFx.current
    val c = T.colors
    val done by rememberUpdatedState(onDone)

    LaunchedEffect(Unit) {
        var last = -1L
        while (!over) {
            val frame = withFrameMillis { it }
            // a long gap (the app in the background) counts as a single short frame
            val dt = if (last < 0) 0L else (frame - last).coerceIn(0L, 50L)
            last = frame
            ms += dt
            var out = 0
            levels = levels.mapIndexed { k, v ->
                val next = v - Candles.burnPerSecond(seed, k, ms) * dt / 1000f
                if (next <= 0f) { out++; 1f } else next
            }
            if (out > 0) {
                lives -= out; repeat(out) { perf.miss() }; fx.burst(FxKind.Bad, "Went out")
                if (lives <= 0) { over = true; delay(900); done(points) }
            }
        }
    }
    fun tend(k: Int) {
        if (over) return
        val got = Candles.points(levels[k])
        if (got == 0) return
        points += got; perf.hit()
        levels = levels.toMutableList().also { it[k] = 1f }
        fx.burst(FxKind.Stars, "+$got")
    }

    Column(Modifier.fillMaxSize()) {
        RoundHud(points, "Lives", lifeDots(lives), detail = "keep them burning")
        Text("Tap a low candle before it goes out", style = Type.footnote, color = c.secondary, modifier = Modifier.fillMaxWidth().padding(top = 8.dp), textAlign = TextAlign.Center)
        Column(Modifier.weight(1f).fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            repeat(2) { row ->
                Row(Modifier.weight(1f).fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    repeat(3) { col ->
                        val k = row * 3 + col
                        val v = levels[k]
                        val low = v < .28f
                        val shape = RoundedCornerShape(22.dp)
                        Canvas(
                            Modifier.weight(1f).fillMaxHeight().clip(shape).background(c.card)
                                .border(if (low) 2.dp else 1.dp, if (low) Color(0xFFFF8FA3) else if (v < Candles.TEND_BELOW) c.accent.copy(alpha = .45f) else Color.White.copy(alpha = .08f), shape)
                                .tapAnywhere { tend(k) },
                        ) { gameCandle(v, ms / 1000f, k) }
                    }
                }
            }
        }
    }
}

/** A candle whose wax is what is left to burn. */
private fun DrawScope.gameCandle(level: Float, t: Float, k: Int) {
    val foot = Offset(size.width / 2f, size.height * .9f)
    val w = size.width * .26f
    val h = size.height * (.08f + .54f * level.coerceIn(0f, 1f))
    drawRoundRect(Brush.horizontalGradient(listOf(Color(0xFFFFF1DC), Color(0xFFD9B58C)), startX = foot.x - w / 2f, endX = foot.x + w / 2f), foot - Offset(w / 2f, h), Size(w, h), CornerRadius(w * .25f))
    drawRoundRect(Color(0xFF8A6A4A), Offset(foot.x - w, foot.y - 2.dp.toPx()), Size(w * 2f, 6.dp.toPx()), CornerRadius(3.dp.toPx()))
    val wick = foot - Offset(0f, h)
    val strength = .45f + .55f * level.coerceIn(0f, 1f)
    val f = strength * (1f + .12f * sin(t * 11f + k * 2f))
    val s = size.height * .17f
    glow(wick - Offset(0f, s * .5f), s * 1.9f * f, Color(0xFFFFB454), .5f * strength)
    drawPath(Path().apply {
        moveTo(wick.x, wick.y)
        quadraticTo(wick.x + s * .42f * f, wick.y - s * .15f, wick.x + sin(t * 4f + k) * s * .06f, wick.y - s * f)
        quadraticTo(wick.x - s * .42f * f, wick.y - s * .15f, wick.x, wick.y)
        close()
    }, Brush.verticalGradient(listOf(Color(0xFFFFF3C4), Color(0xFFFFA83C), Color(0xFFFF6A2A)), startY = wick.y - s, endY = wick.y))
}
