package app.tandem.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.tandem.data.Yalda
import app.tandem.ui.pets.rememberReducedMotion
import app.tandem.ui.theme.T
import app.tandem.ui.theme.Type
import kotlinx.coroutines.delay
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin
import kotlin.random.Random

/*
 * Yalda night, the surprise: a garland of little pomegranates and lights along the top of the app, seeds and
 * snow drifting down, candlelight rising from below, and on Today a korsi spread with pomegranates, watermelon,
 * candles and the Divan of Hafez, which can be opened for a fortune. Everything is drawn here; the overlay
 * lets every touch through and holds still when animations are off.
 */

private val Rind = Color(0xFF2F7D4F)
private val RindLight = Color(0xFFBEE8B4)
private val Melon = Color(0xFFE8425A)
private val Pome = Color(0xFFC21F3A)
private val PomeLight = Color(0xFFFF6F7D)
private val PomeDark = Color(0xFF7E0F28)
private val Gold = Color(0xFFFFD58A)
private val Cream = Color(0xFFFFEBD2)

/** True while the surprise is on; looked at again every half minute, so it starts and ends by itself. */
@Composable
fun rememberYaldaSeason(): Boolean {
    var on by remember { mutableStateOf(Yalda.active()) }
    LaunchedEffect(Unit) { while (true) { on = Yalda.active(); delay(30_000) } }
    return on
}

/** Seconds of animation, about thirty steps a second. Read it inside a draw block, so only the drawing repeats. */
@Composable
private fun rememberSeconds(): State<Float> {
    val reduced = rememberReducedMotion()
    val t = remember { mutableFloatStateOf(0f) }
    if (!reduced) LaunchedEffect(Unit) {
        val start = withFrameNanos { it }
        while (true) withFrameNanos { val s = (it - start) / 1e9f; if (s - t.floatValue >= .031f) t.floatValue = s }
    }
    return t
}

private class Drift(val x: Float, val y: Float, val speed: Float, val size: Float, val phase: Float, val seed: Boolean)

/** Over the whole app, under nobody's fingers. */
@Composable
fun YaldaOverlay(modifier: Modifier = Modifier) {
    val seconds = rememberSeconds()
    val drifts = remember { val r = Random(1405); List(30) { Drift(r.nextFloat(), r.nextFloat(), .018f + r.nextFloat() * .03f, .6f + r.nextFloat() * .7f, r.nextFloat() * 6.28f, it % 3 != 0) } }
    val statusTop = WindowInsets.statusBars.getTop(LocalDensity.current)
    Canvas(modifier) {
        val t = seconds.value
        // candlelight rising from the bottom of the room
        val flick = .85f + .15f * sin(t * 3.1f) * sin(t * 1.7f)
        drawRect(Brush.verticalGradient(listOf(Color.Transparent, Color(0xFFFF6A3D).copy(alpha = .11f * flick)), startY = size.height * .68f, endY = size.height))
        drifts.forEach { d ->
            val y = (((d.y + d.speed * t) % 1.1f) - .05f) * size.height
            val x = (d.x + sin(t * .9f * d.size + d.phase) * .02f) * size.width
            if (d.seed) aril(Offset(x, y), (2.4f + 1.8f * d.size).dp.toPx(), d.phase * 57f + t * 24f, .55f)
            else drawCircle(Color.White.copy(alpha = .35f * d.size), (1f + d.size).dp.toPx(), Offset(x, y))
        }
        garland(statusTop * .35f, t)
    }
}

/** A string in three swags with pomegranates hanging from it and small lights between. */
private fun DrawScope.garland(top: Float, t: Float) {
    val swags = 3
    val w = size.width / swags
    val sag = 13.dp.toPx()
    val path = Path().apply {
        moveTo(0f, top)
        for (s in 0 until swags) quadraticTo(w * s + w / 2f, top + sag * 2f, w * (s + 1), top)
    }
    drawPath(path, Color(0xFF6E8F5E).copy(alpha = .8f), style = Stroke(1.4.dp.toPx()))
    fun onString(s: Int, u: Float) = Offset(w * s + w * u, top + sag * 4f * u * (1f - u))
    for (s in 0 until swags) {
        for (k in 1..5) {
            val u = k / 6f
            val p = onString(s, u)
            if (k % 2 == 1) {
                val a = .55f + .45f * sin(t * 2.2f + s * 2f + k)
                glowDot(p + Offset(0f, 4.dp.toPx()), 7.dp.toPx(), Gold, .45f * a)
                drawCircle(Cream.copy(alpha = .6f + .4f * a), 1.6.dp.toPx(), p + Offset(0f, 4.dp.toPx()))
            } else {
                val swing = sin(t * 1.3f + s + k) * 5f
                rotate(swing, p) {
                    val c = p + Offset(0f, 11.dp.toPx())
                    drawLine(Color(0xFF6E8F5E), p, c - Offset(0f, 5.dp.toPx()), 1.dp.toPx())
                    pomegranate(c, 6.dp.toPx())
                }
            }
        }
    }
}

private fun DrawScope.glowDot(c: Offset, r: Float, col: Color, alpha: Float) =
    drawCircle(Brush.radialGradient(listOf(col.copy(alpha = alpha.coerceIn(0f, 1f)), col.copy(alpha = 0f)), center = c, radius = r), r, c)

private fun DrawScope.aril(p: Offset, s: Float, angle: Float, alpha: Float) {
    rotate(angle, p) {
        val path = Path().apply { moveTo(p.x, p.y - s); quadraticTo(p.x + s * .95f, p.y - s * .15f, p.x, p.y + s); quadraticTo(p.x - s * .95f, p.y - s * .15f, p.x, p.y - s); close() }
        drawPath(path, Brush.radialGradient(listOf(PomeLight, Pome), center = p + Offset(-s * .3f, -s * .3f), radius = s * 1.3f), alpha = alpha)
        drawCircle(Color.White.copy(alpha = alpha), s * .18f, p + Offset(-s * .25f, -s * .35f))
    }
}

private fun DrawScope.pomegranate(c: Offset, r: Float) {
    // the crown
    val crown = Path().apply {
        moveTo(c.x - r * .38f, c.y - r * .82f); lineTo(c.x - r * .42f, c.y - r * 1.38f); lineTo(c.x - r * .14f, c.y - r * 1.12f)
        lineTo(c.x, c.y - r * 1.45f); lineTo(c.x + r * .16f, c.y - r * 1.12f); lineTo(c.x + r * .44f, c.y - r * 1.36f); lineTo(c.x + r * .38f, c.y - r * .82f); close()
    }
    drawPath(crown, Color(0xFF9E1B33))
    drawCircle(Brush.radialGradient(listOf(PomeLight, Pome, PomeDark), center = c + Offset(-r * .35f, -r * .35f), radius = r * 1.6f), r, c)
    drawCircle(Color.White.copy(alpha = .35f), r * .17f, c + Offset(-r * .42f, -r * .42f))
}

private fun DrawScope.openPomegranate(c: Offset, r: Float) {
    pomegranate(c, r)
    drawCircle(Cream, r * .72f, c + Offset(0f, r * .08f))
    drawCircle(PomeDark, r * .6f, c + Offset(0f, r * .08f))
    val rr = Random(7)
    for (ring in listOf(.44f to 9, .22f to 5, 0f to 1)) for (k in 0 until ring.second) {
        val a = k / ring.second.toFloat() * 2f * PI.toFloat() + ring.first * 3f
        aril(c + Offset(cos(a) * r * ring.first, r * .08f + sin(a) * r * ring.first), r * .13f, rr.nextFloat() * 360f, 1f)
    }
}

private fun DrawScope.melonSlice(base: Offset, r: Float, tilt: Float) {
    rotate(tilt, base) {
        fun half(rad: Float, col: Color) = drawArc(col, 0f, 180f, true, base - Offset(rad, rad), Size(rad * 2f, rad * 2f))
        half(r, Rind); half(r * .9f, RindLight); half(r * .81f, Melon)
        for ((dx, dy) in listOf(-.5f to .2f, -.22f to .42f, .08f to .24f, .34f to .45f, .55f to .18f, .1f to .58f, -.38f to .5f)) {
            val p = base + Offset(dx * r, dy * r)
            rotate(dx * 40f, p) { drawOval(Color(0xFF2A0F14), p - Offset(r * .028f, r * .05f), Size(r * .056f, r * .1f)) }
        }
    }
}

private fun DrawScope.candle(foot: Offset, h: Float, t: Float, k: Int) {
    val w = h * .26f
    drawRoundRect(Brush.horizontalGradient(listOf(Cream, Color(0xFFE5C29A)), startX = foot.x - w / 2f, endX = foot.x + w / 2f), foot - Offset(w / 2f, h), Size(w, h), CornerRadius(w * .3f))
    val wick = foot - Offset(0f, h + h * .06f)
    val f = 1f + .14f * sin(t * 9f + k * 2.1f) * sin(t * 4.3f + k)
    val lean = sin(t * 3.3f + k) * h * .03f
    glowDot(wick - Offset(0f, h * .22f), h * 1.15f, Color(0xFFFFB454), .34f * f)
    val flame = Path().apply {
        moveTo(wick.x - h * .11f, wick.y - h * .13f)
        quadraticTo(wick.x - h * .13f, wick.y, wick.x, wick.y)
        quadraticTo(wick.x + h * .13f, wick.y, wick.x + h * .11f, wick.y - h * .13f)
        quadraticTo(wick.x + h * .07f, wick.y - h * .26f, wick.x + lean, wick.y - h * .44f * f)
        quadraticTo(wick.x - h * .07f, wick.y - h * .26f, wick.x - h * .11f, wick.y - h * .13f)
        close()
    }
    drawPath(flame, Brush.verticalGradient(listOf(Color(0xFFFFF3C4), Color(0xFFFFA83C), Color(0xFFFF6A2A)), startY = wick.y - h * .44f, endY = wick.y))
}

/** The Divan of Hafez, lying a little open to the side, with a bookmark ribbon. */
private fun DrawScope.divan(c: Offset, w: Float) {
    val h = w * .34f
    drawRoundRect(Color(0xFF173A4E), c - Offset(w / 2f, h / 2f), Size(w, h), CornerRadius(h * .16f))
    drawRect(Cream, c - Offset(w * .46f, h * .5f - h * .72f), Size(w * .92f, h * .13f))
    drawRoundRect(Gold.copy(alpha = .9f), c - Offset(w * .4f, h * .34f), Size(w * .8f, h * .5f), CornerRadius(h * .1f), style = Stroke(1.dp.toPx()))
    drawCircle(Gold, h * .1f, c - Offset(0f, h * .09f), style = Stroke(1.2.dp.toPx()))
    drawLine(Pome, c + Offset(w * .22f, h * .45f), c + Offset(w * .27f, h * .92f), 3.dp.toPx(), StrokeCap.Round)
}

private class Spark(val born: Float, val from: Offset, val vx: Float, val vy: Float, val spin: Float)

/** The spread for the longest night, for Today. Tapping it scatters seeds; the book opens a fortune. */
@Composable
fun YaldaTable(names: String, modifier: Modifier = Modifier) {
    val c = T.colors
    val seconds = rememberSeconds()
    val still = rememberReducedMotion()
    var sparks by remember { mutableStateOf(listOf<Spark>()) }
    var fal by remember { mutableStateOf<Int?>(null) }
    val shape = RoundedCornerShape(26.dp)
    Column(
        modifier.clip(shape).background(Brush.verticalGradient(listOf(Color(0xFF1B0F3C), Color(0xFF4A1432), Color(0xFF6E1B2C))))
            .border(1.dp, Gold.copy(alpha = .35f), shape),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text("شب یلدا مبارک", style = Type.largeTitle.copy(fontSize = 30.sp, textDirection = TextDirection.Rtl), color = Cream, textAlign = TextAlign.Center, modifier = Modifier.padding(top = 18.dp))
        Text("The longest night of the year, $names", style = Type.footnote, color = Cream.copy(alpha = .75f), textAlign = TextAlign.Center, modifier = Modifier.padding(horizontal = 16.dp, vertical = 2.dp))
        Canvas(
            Modifier.fillMaxWidth().height(230.dp).pointerInput(Unit) {
                detectTapGestures { at ->
                    if (still) return@detectTapGestures      // nothing would carry the seeds away again
                    val now = seconds.value
                    val r = Random(at.x.toInt() * 31 + at.y.toInt())
                    sparks = (sparks.filter { now - it.born < 1.4f } + List(14) { Spark(now, at, (r.nextFloat() - .5f) * 260f, -80f - r.nextFloat() * 190f, r.nextFloat() * 360f) }).takeLast(70)
                }
            },
        ) {
            val t = seconds.value
            val w = size.width; val h = size.height
            // the winter window above: a moon and a few stars
            val moon = Offset(w * .82f, h * .2f)
            glowDot(moon, h * .3f, Cream, .35f)
            drawCircle(Cream, h * .085f, moon)
            drawCircle(Color(0xFF3A1238), h * .075f, moon + Offset(h * .045f, -h * .025f))
            val sr = Random(30)
            repeat(16) { k -> drawCircle(Color.White.copy(alpha = (.35f + .35f * sin(t * 1.4f + k)).coerceIn(0f, 1f)), 1.2.dp.toPx(), Offset(sr.nextFloat() * w, sr.nextFloat() * h * .36f)) }
            // the korsi: a quilt falling to the floor and the table top on it
            val top = h * .68f
            val quilt = Path().apply {
                moveTo(w * .1f, top); lineTo(w * .9f, top); quadraticTo(w * .94f, h * .9f, w * .98f, h)
                lineTo(w * .02f, h); quadraticTo(w * .06f, h * .9f, w * .1f, top); close()
            }
            drawPath(quilt, Brush.verticalGradient(listOf(Color(0xFFB0283F), Color(0xFF6B1230)), startY = top, endY = h))
            for (k in 0..7) {
                val x = w * (.14f + k * .104f)
                val d = Path().apply { moveTo(x, h * .8f); lineTo(x + w * .028f, h * .86f); lineTo(x, h * .92f); lineTo(x - w * .028f, h * .86f); close() }
                drawPath(d, Gold.copy(alpha = .45f), style = Stroke(1.2.dp.toPx()))
            }
            drawRoundRect(Color(0xFF8A4B2A), Offset(w * .07f, top - h * .035f), Size(w * .86f, h * .07f), CornerRadius(h * .03f))
            val ground = top - h * .035f
            candle(Offset(w * .14f, ground), h * .3f, t, 0)
            candle(Offset(w * .87f, ground), h * .24f, t, 1)
            melonSlice(Offset(w * .31f, ground - h * .18f), h * .19f, -7f)
            pomegranate(Offset(w * .51f, ground - h * .105f), h * .105f)
            openPomegranate(Offset(w * .645f, ground - h * .085f), h * .085f)
            pomegranate(Offset(w * .565f, ground - h * .045f), h * .045f)
            divan(Offset(w * .765f, ground - h * .03f), h * .3f)
            // seeds scattered by a tap
            sparks.forEach { s ->
                val age = t - s.born
                if (age in 0f..1.4f) {
                    val k = 1.dp.toPx()
                    aril(s.from + Offset(s.vx * age * k, (s.vy * age + 260f * age * age) * k), 4.dp.toPx(), s.spin + age * 220f, 1f - age / 1.4f)
                }
            }
        }
        Box(
            Modifier.padding(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 16.dp).fillMaxWidth()
                .clip(RoundedCornerShape(50)).background(Gold).pressable { fal = Random.nextInt(FALS.size) }.padding(vertical = 13.dp),
            contentAlignment = Alignment.Center,
        ) { Text("Open the Divan of Hafez", style = Type.headline, color = Color(0xFF3A1020)) }
    }
    fal?.let { i ->
        val f = FALS[i]
        AlertDialog(
            onDismissRequest = { fal = null }, containerColor = c.sheet,
            title = { Text("Your fortune tonight", color = c.label) },
            text = {
                Column(Modifier.verticalScroll(rememberScrollState()), horizontalAlignment = Alignment.CenterHorizontally) {
                    val verse = TextStyle(fontSize = 16.sp, lineHeight = 28.sp, textDirection = TextDirection.Rtl)
                    Text(f.first, style = verse, color = c.label, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth())
                    Text(f.second, style = verse, color = c.label, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(top = 6.dp))
                    Text(f.third, style = Type.footnote, color = c.secondary, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(top = 14.dp))
                }
            },
            confirmButton = { TextButton(onClick = { fal = (i + 1 + Random.nextInt(FALS.size - 1)) % FALS.size }) { Text("Another", color = c.accent) } },
            dismissButton = { TextButton(onClick = { fal = null }) { Text("Close the book", color = c.secondary) } },
        )
    }
}

/** Couplets from the Divan of Hafez (14th century, long out of copyright), with a few words of our own on each. */
private val FALS = listOf(
    Triple("الا یا ایها الساقی ادر کأسا و ناولها", "که عشق آسان نمود اول ولی افتاد مشکل‌ها", "Love looked easy at first. The good kind is worth the hard parts"),
    Triple("یوسف گمگشته بازآید به کنعان غم مخور", "کلبه احزان شود روزی گلستان غم مخور", "What was lost finds its way home. Don't grieve: even this will bloom"),
    Triple("اگر آن ترک شیرازی به دست آرد دل ما را", "به خال هندویش بخشم سمرقند و بخارا را", "Some hearts are worth giving whole cities for. You know whose"),
    Triple("درخت دوستی بنشان که کام دل به بار آرد", "نهال دشمنی برکن که رنج بی‌شمار آرد", "Plant the tree of friendship and pull up the old quarrels"),
    Triple("هرگز نمیرد آن که دلش زنده شد به عشق", "ثبت است بر جریده عالم دوام ما", "A heart woken by love does not fade. Yours is written down for good"),
    Triple("مژده ای دل که مسیحا نفسی می‌آید", "که ز انفاس خوشش بوی کسی می‌آید", "Good news, heart: someone who makes things better is on the way"),
    Triple("دوش دیدم که ملائک در میخانه زدند", "گل آدم بسرشتند و به پیمانه زدند", "Something sweet was being made for you while you slept"),
    Triple("سال‌ها دل طلب جام جم از ما می‌کرد", "وآنچه خود داشت ز بیگانه تمنا می‌کرد", "What you have been looking for, you already hold. Look beside you"),
    Triple("صبا به لطف بگو آن غزال رعنا را", "که سر به کوه و بیابان تو داده‌ای ما را", "Send word to the one you chase. They would like to hear it"),
)
