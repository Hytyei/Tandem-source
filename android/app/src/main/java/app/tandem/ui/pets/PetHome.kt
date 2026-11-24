package app.tandem.ui.pets

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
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
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.tandem.data.CosmosResponse
import app.tandem.data.ShopItem
import app.tandem.ui.components.PrimaryButton
import app.tandem.ui.components.SoftCard
import app.tandem.ui.components.pressable
import app.tandem.ui.theme.T
import app.tandem.ui.theme.Type
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

// ------------------------------------------------------------------ looks
/** Two colours per style: the body and its trim. */
private class Paint2(val body: Color, val trim: Color, val extra: Color = trim)

private fun feederPaint(style: String) = when (style) {
    "ceramic" -> Paint2(Color(0xFFF7F4EF), Color(0xFF7FA7D9))
    "copper" -> Paint2(Color(0xFFD08A57), Color(0xFF8A4B2A), Color(0xFFF1C08F))
    "starry" -> Paint2(Color(0xFF2E3366), Color(0xFFF2D27A))
    else -> Paint2(Color(0xFFF3E6D3), Color(0xFFE8A87C))
}
private fun fountainPaint(style: String) = when (style) {
    "glass" -> Paint2(Color(0x66FFFFFF), Color(0xFFA8D8F0))
    "lotus" -> Paint2(Color(0xFFF6C1CF), Color(0xFF8FC9A3))
    "moonlit" -> Paint2(Color(0xFF3A3F6E), Color(0xFFBFD3FF))
    else -> Paint2(Color(0xFFDCEBF2), Color(0xFF7FB6D6))
}
private fun toyPaint(style: String) = when (style) {
    "pastel" -> Paint2(Color(0xFFF7B8C8), Color(0xFFB8D8F7), Color(0xFFFFF0B8))
    "rainbow" -> Paint2(Color(0xFFFF8A80), Color(0xFF82B1FF), Color(0xFFFFE57F))
    else -> Paint2(Color(0xFFE86A6A), Color(0xFFFFD36E), Color(0xFFFFF4E0))
}
private fun bedPaint(style: String) = when (style) {
    "velvet" -> Paint2(Color(0xFF8E4A6B), Color(0xFFC27A9A))
    "cloud" -> Paint2(Color(0xFFF4F6FB), Color(0xFFDDE4F3))
    else -> Paint2(Color(0xFFD9B08C), Color(0xFFF6E6D2))
}
private val Kibble = Color(0xFFB9773F)
private val Water = Color(0xFF8FD3F4)

/** How full a stocked item is, 0..1, from days left out of a full week. */
private fun ShopItem.fill() = ((daysLeft ?: 0.0) / (full ?: 7).toDouble()).toFloat().coerceIn(0f, 1f)

// ------------------------------------------------------------------ the scene
/**
 * The pets' home, drawn behind the pet: the bed it sits on, the auto feeder on the left, the water fountain on
 * the right and a toy at its feet. Each in its style; the feeder and fountain show how full they are.
 */
@Composable
fun HomeScene(res: CosmosResponse, species: String, night: Boolean, modifier: Modifier = Modifier) {
    val reduced = rememberReducedMotion()
    val feeder = res.item("feeder")?.takeIf { it.owned }
    val fountain = res.item("fountain")?.takeIf { it.owned }
    val toys = res.item("toys")?.takeIf { it.owned }
    val bed = res.item("bed")?.takeIf { it.owned }
    val flow = if (reduced || fountain == null || fountain.fill() <= 0f) 0f else {
        val t = rememberInfiniteTransition(label = "fountain")
        t.animateFloat(0f, 1f, infiniteRepeatable(tween(1800, easing = LinearEasing), RepeatMode.Restart), label = "flow").value
    }
    Canvas(modifier) {
        val ground = size.height - 14.dp.toPx()
        val dim = if (night) .82f else 1f
        bed?.let { drawBed(Offset(size.width / 2f, ground - 4.dp.toPx()), 96.dp.toPx(), bedPaint(it.style), dim) }
        feeder?.let { drawFeeder(Offset(size.width * .13f, ground), 30.dp.toPx(), feederPaint(it.style), it.fill(), it.style == "starry", dim) }
        fountain?.let { drawFountain(Offset(size.width * .87f, ground), 30.dp.toPx(), fountainPaint(it.style), it.fill(), flow, it.style == "lotus", dim) }
        toys?.let { drawToy(species, Offset(size.width * .29f, ground - 2.dp.toPx()), 13.dp.toPx(), toyPaint(it.style), dim) }
    }
}

private fun Color.dim(k: Float) = if (k >= 1f) this else Color(red * k, green * k, blue * k, alpha)

private fun DrawScope.shadow(at: Offset, w: Float) {
    drawOval(Color.Black.copy(alpha = .16f), Offset(at.x - w / 2f, at.y - w * .07f), Size(w, w * .14f))
}

/** A cushion seen from the front: a rim and a soft middle. [r] is half its width. */
private fun DrawScope.drawBed(at: Offset, r: Float, p: Paint2, k: Float) {
    shadow(Offset(at.x, at.y + r * .12f), r * 2.1f)
    drawOval(p.body.dim(k), Offset(at.x - r, at.y - r * .3f), Size(r * 2f, r * .52f))
    drawOval(p.trim.dim(k), Offset(at.x - r * .82f, at.y - r * .26f), Size(r * 1.64f, r * .34f))
    drawOval(Color.White.copy(alpha = .18f), Offset(at.x - r * .6f, at.y - r * .25f), Size(r * .7f, r * .1f))
}

/** A hopper on a bowl: the hopper shows the food level. [s] is the bowl's half width. */
private fun DrawScope.drawFeeder(at: Offset, s: Float, p: Paint2, fill: Float, stars: Boolean, k: Float) {
    shadow(at, s * 2.3f)
    val hw = s * .62f; val hh = s * 1.5f
    val top = at.y - s * .5f - hh
    val hopper = androidx.compose.ui.geometry.RoundRect(at.x - hw, top, at.x + hw, at.y - s * .4f, CornerRadius(s * .28f))
    drawRoundRect(p.body.dim(k), Offset(hopper.left, hopper.top), Size(hopper.width, hopper.height), CornerRadius(s * .28f))
    // the window and the food inside it
    val wx = at.x - hw * .55f; val ww = hw * 1.1f; val wy = top + s * .2f; val wh = hh - s * .55f
    drawRoundRect(Color.White.copy(alpha = .55f), Offset(wx, wy), Size(ww, wh), CornerRadius(s * .18f))
    if (fill > 0f) drawRoundRect(Kibble.dim(k), Offset(wx, wy + wh * (1f - fill)), Size(ww, wh * fill), CornerRadius(s * .18f))
    drawRoundRect(p.trim.dim(k), Offset(at.x - hw * 1.05f, top - s * .12f), Size(hw * 2.1f, s * .26f), CornerRadius(s * .13f))
    if (stars) for (i in 0..2) drawCircle(p.trim.copy(alpha = .9f), s * .05f, Offset(at.x - hw * .7f + i * hw * .7f, top + hh * .9f))
    // the bowl
    val bowl = Path().apply {
        moveTo(at.x - s, at.y - s * .5f); lineTo(at.x + s, at.y - s * .5f)
        quadraticTo(at.x + s * .9f, at.y, at.x + s * .55f, at.y); lineTo(at.x - s * .55f, at.y)
        quadraticTo(at.x - s * .9f, at.y, at.x - s, at.y - s * .5f); close()
    }
    drawPath(bowl, p.trim.dim(k))
    if (fill > 0f) for (i in 0..4) drawCircle(Kibble.dim(k), s * .13f, Offset(at.x - s * .55f + i * s * .27f, at.y - s * .52f))
    drawOval(p.body.dim(k).copy(alpha = .9f), Offset(at.x - s, at.y - s * .62f), Size(s * 2f, s * .24f))
}

/** A round fountain with a small arc of water. [flow] 0..1 moves the drops along the arc. */
private fun DrawScope.drawFountain(at: Offset, s: Float, p: Paint2, fill: Float, flow: Float, lotus: Boolean, k: Float) {
    shadow(at, s * 2.4f)
    val body = Path().apply {
        moveTo(at.x - s * 1.05f, at.y - s * .9f)
        cubicTo(at.x - s * 1.05f, at.y - s * .1f, at.x - s * .7f, at.y, at.x, at.y)
        cubicTo(at.x + s * .7f, at.y, at.x + s * 1.05f, at.y - s * .1f, at.x + s * 1.05f, at.y - s * .9f); close()
    }
    drawPath(body, p.body.dim(k))
    if (lotus) for (i in -2..2) drawOval(p.trim.dim(k).copy(alpha = .85f), Offset(at.x + i * s * .4f - s * .2f, at.y - s * .75f), Size(s * .4f, s * .55f))
    drawOval(p.trim.dim(k), Offset(at.x - s * 1.05f, at.y - s * 1.05f), Size(s * 2.1f, s * .32f))
    if (fill > 0f) drawOval(Water.dim(k).copy(alpha = .55f + .4f * fill), Offset(at.x - s * .9f, at.y - s * 1.0f), Size(s * 1.8f, s * .22f))
    // the spout and the arc of water
    drawRoundRect(p.trim.dim(k), Offset(at.x - s * .1f, at.y - s * 1.6f), Size(s * .2f, s * .62f), CornerRadius(s * .1f))
    if (fill > 0f) {
        val c0 = Offset(at.x, at.y - s * 1.6f)
        for (i in 0..5) {
            val t = ((i / 6f) + flow) % 1f
            val x = c0.x + s * .75f * t; val y = c0.y - s * .45f * sin(PI * t).toFloat() + s * .55f * t * t
            drawCircle(Water.dim(k).copy(alpha = .85f - .4f * t), s * (.09f - .03f * t), Offset(x, y))
        }
    }
}

/** A toy for the species: a yarn ball, a bone, a carrot, a little wheel or a bell. */
private fun DrawScope.drawToy(species: String, at: Offset, r: Float, p: Paint2, k: Float) {
    shadow(Offset(at.x, at.y + r * .1f), r * 2.2f)
    when (species) {
        "dog" -> {
            val y = at.y - r * .55f
            drawRoundRect(p.extra.dim(k), Offset(at.x - r * 1.1f, y - r * .22f), Size(r * 2.2f, r * .44f), CornerRadius(r * .22f))
            for (sx in listOf(-1f, 1f)) for (sy in listOf(-1f, 1f)) drawCircle(p.extra.dim(k), r * .3f, Offset(at.x + sx * r * 1.1f, y + sy * r * .22f))
            drawCircle(p.body.dim(k), r * .14f, Offset(at.x, y))
        }
        "rabbit" -> {
            val tip = Offset(at.x + r * 1.1f, at.y - r * .2f)
            val carrot = Path().apply { moveTo(at.x - r * .8f, at.y - r * .75f); lineTo(at.x - r * .5f, at.y - r * .1f); lineTo(tip.x, tip.y); close() }
            drawPath(carrot, Color(0xFFF59A4A).dim(k))
            drawLine(p.trim.dim(k), Offset(at.x - r * .75f, at.y - r * .5f), Offset(at.x - r * 1.2f, at.y - r * 1.0f), r * .18f, StrokeCap.Round)
            drawLine(Color(0xFF7CC47F).dim(k), Offset(at.x - r * .7f, at.y - r * .55f), Offset(at.x - r * .95f, at.y - r * 1.15f), r * .16f, StrokeCap.Round)
        }
        "hamster" -> {
            val ctr = Offset(at.x, at.y - r * 1.0f)
            drawCircle(p.body.dim(k), r * 1.0f, ctr, style = Stroke(r * .2f))
            for (i in 0 until 8) { val a = i * PI / 4; drawLine(p.trim.dim(k), ctr, Offset(ctr.x + r * cos(a).toFloat(), ctr.y + r * sin(a).toFloat()), r * .08f) }
            drawLine(p.trim.dim(k), Offset(ctr.x - r * .6f, at.y), Offset(ctr.x, ctr.y), r * .16f, StrokeCap.Round)
            drawLine(p.trim.dim(k), Offset(ctr.x + r * .6f, at.y), Offset(ctr.x, ctr.y), r * .16f, StrokeCap.Round)
        }
        "parrot" -> {
            val ctr = Offset(at.x, at.y - r * .6f)
            drawLine(p.trim.dim(k), Offset(ctr.x, ctr.y - r * .9f), Offset(ctr.x, ctr.y - r * .45f), r * .12f, StrokeCap.Round)
            drawCircle(p.extra.dim(k), r * .6f, ctr)
            drawCircle(p.body.dim(k), r * .2f, Offset(ctr.x, ctr.y + r * .35f))
            drawCircle(Color.White.copy(alpha = .4f), r * .16f, Offset(ctr.x - r * .22f, ctr.y - r * .2f))
        }
        else -> {
            val ctr = Offset(at.x, at.y - r * .7f)
            drawCircle(p.body.dim(k), r * .72f, ctr)
            for (i in -1..1) drawArc(p.trim.dim(k).copy(alpha = .8f), 200f + i * 25f, 140f, false, Offset(ctr.x - r * .55f + i * r * .12f, ctr.y - r * .55f), Size(r * 1.1f, r * 1.1f), style = Stroke(r * .08f))
            drawLine(p.body.dim(k), Offset(ctr.x + r * .6f, ctr.y + r * .4f), Offset(ctr.x + r * 1.4f, at.y), r * .08f, StrokeCap.Round)
        }
    }
}

/** A small round preview of an item in a style, for the shop. */
@Composable
private fun ItemPreview(item: String, style: String, species: String, modifier: Modifier) {
    Canvas(modifier) {
        val at = Offset(size.width / 2f, size.height * .82f); val s = size.minDimension
        when (item) {
            "feeder" -> drawFeeder(at, s * .24f, feederPaint(style), .7f, style == "starry", 1f)
            "fountain" -> drawFountain(at, s * .26f, fountainPaint(style), .8f, .3f, style == "lotus", 1f)
            "toys" -> drawToy(species, Offset(at.x, at.y - s * .05f), s * .2f, toyPaint(style), 1f)
            else -> drawBed(Offset(at.x, at.y - s * .12f), s * .38f, bedPaint(style), 1f)
        }
    }
}

// ------------------------------------------------------------------ the home card
private fun needWord(need: String?) = when (need) { "hunger" -> "food"; "thirst" -> "water"; else -> "love" }
private fun daysText(d: Double) = when {
    d <= .05 -> "Empty"
    d < 1 -> "Less than a day"
    else -> { val n = d.toInt(); if (n == 1) "1 day left" else "$n days left" }
}

/** What the pets' home holds: each item with its days left and a way to fill it up, then the shop. */
@Composable
fun HomeCard(res: CosmosResponse, onRefill: (ShopItem) -> Unit, onShop: () -> Unit, modifier: Modifier = Modifier) {
    val c = T.colors
    SoftCard(modifier, padding = 18.dp) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("Their home", style = Type.footnote, color = c.secondary, modifier = Modifier.weight(1f))
            Text("${res.cosmos.coins} coins", style = Type.footnote.copy(fontFamily = FontFamily.Monospace), color = c.secondary)
        }
        val stocked = res.shop.filter { it.owned && it.need != null }
        stocked.forEach { it ->
            Spacer(Modifier.height(14.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text(it.name, style = Type.callout, color = c.label)
                    Text(
                        "${daysText(it.daysLeft ?: 0.0)} · keeps ${needWord(it.need)} at ${it.level}",
                        style = Type.caption.copy(fontWeight = FontWeight.Normal), color = if ((it.daysLeft ?: 0.0) <= 1.0) c.accent else c.tertiary,
                    )
                    Box(Modifier.padding(top = 6.dp).fillMaxWidth(.9f).height(4.dp).clip(RoundedCornerShape(2.dp)).background(Color.White.copy(alpha = .10f))) {
                        Box(Modifier.fillMaxHeight().fillMaxWidth(it.fill()).clip(RoundedCornerShape(2.dp)).background(if ((it.daysLeft ?: 0.0) <= 1.0) c.accent else Color(0xFFF6F2FF).copy(alpha = .8f)))
                    }
                }
                val price = it.refill ?: 0
                val can = price > 0 && res.cosmos.coins >= price
                Box(
                    Modifier.clip(RoundedCornerShape(50)).background(if (can) Color.White.copy(alpha = .14f) else c.card)
                        .border(1.dp, Color.White.copy(alpha = if (can) .2f else .07f), RoundedCornerShape(50))
                        .pressable(enabled = price > 0) { onRefill(it) }.padding(horizontal = 14.dp, vertical = 8.dp),
                ) {
                    Text(if (price <= 0) "Full" else "Fill · $price", style = Type.footnote.copy(fontWeight = FontWeight.Medium), color = if (price > 0) c.label else c.tertiary)
                }
            }
        }
        if (res.owned("bed")) {
            Spacer(Modifier.height(14.dp))
            Text("Cozy bed", style = Type.callout, color = c.label)
            Text("They miss you a little more slowly", style = Type.caption.copy(fontWeight = FontWeight.Normal), color = c.tertiary)
        }
        Text(
            "Filled up, they look after themselves for a week. Treats, cuddles and pats are how they grow close to you",
            style = Type.caption.copy(fontWeight = FontWeight.Normal), color = c.tertiary, modifier = Modifier.padding(top = 14.dp),
        )
        Spacer(Modifier.height(12.dp))
        PrimaryButton("Shop for their home", onClick = onShop, color = Color(0xFFF6F2FF))
    }
}

// ------------------------------------------------------------------ the shop
private fun blurb(id: String) = when (id) {
    "feeder" -> "Keeps food at 80 on its own. Fill it about once a week"
    "fountain" -> "Keeps water at 80 on its own. Fill it about once a week"
    "toys" -> "Keeps them content while you're busy: love stays at 60, the rest comes from you"
    else -> "Somewhere soft to sleep. They miss you a little more slowly"
}

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun ShopSheet(res: CosmosResponse, species: String, onDismiss: () -> Unit, onBuy: (String) -> Unit, onStyle: (String, String) -> Unit) {
    val c = T.colors
    val sheet = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val coins = res.cosmos.coins
    ModalBottomSheet(onDismissRequest = onDismiss, sheetState = sheet, containerColor = c.sheet, shape = RoundedCornerShape(topStart = 32.dp, topEnd = 32.dp)) {
        Column(Modifier.verticalScroll(rememberScrollState()).navigationBarsPadding().padding(horizontal = 20.dp).padding(bottom = 20.dp)) {
            Text("For their home", style = Type.title, color = c.label)
            Text("You have $coins coins. Moods, notes, pictures, games and dates all earn them", style = Type.footnote, color = c.secondary)
            res.shop.forEach { item ->
                Spacer(Modifier.height(18.dp))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(64.dp).clip(RoundedCornerShape(18.dp)).background(Color.White.copy(alpha = .06f))) {
                        ItemPreview(item.id, item.style, species, Modifier.fillMaxSize())
                    }
                    Spacer(Modifier.width(14.dp))
                    Column(Modifier.weight(1f)) {
                        Text(item.name, style = Type.headline, color = c.label)
                        Text(blurb(item.id), style = Type.caption.copy(fontWeight = FontWeight.Normal), color = c.tertiary)
                    }
                }
                if (!item.owned) {
                    Spacer(Modifier.height(10.dp))
                    PrimaryButton(
                        if (coins >= item.price) "Buy · ${item.price} coins" else "Needs ${item.price - coins} more coins",
                        onClick = { onBuy(item.id) }, enabled = coins >= item.price, color = Color(0xFFF6F2FF),
                    )
                } else {
                    FlowRow(Modifier.padding(top = 10.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        item.styles.forEach { st ->
                            val on = st.id == item.style
                            Row(
                                Modifier.clip(RoundedCornerShape(50)).background(if (on) Color.White.copy(alpha = .16f) else c.card)
                                    .border(1.dp, Color.White.copy(alpha = if (on) .24f else .07f), RoundedCornerShape(50))
                                    .pressable(enabled = !on && (st.owned || coins >= st.price), haptic = false) { onStyle(item.id, st.id) }
                                    .padding(start = 4.dp, end = 12.dp, top = 3.dp, bottom = 3.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Box(Modifier.size(30.dp).clip(CircleShape).background(Color.White.copy(alpha = .06f))) { ItemPreview(item.id, st.id, species, Modifier.fillMaxSize()) }
                                Spacer(Modifier.width(6.dp))
                                Text(st.name, style = Type.footnote.copy(fontWeight = FontWeight.Medium), color = if (on) c.label else c.secondary)
                                if (!st.owned) Text(" · ${st.price}", style = Type.footnote.copy(fontFamily = FontFamily.Monospace, fontSize = 12.sp), color = c.tertiary)
                            }
                        }
                    }
                }
            }
        }
    }
}
