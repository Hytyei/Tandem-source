package app.tandem.data

import org.junit.Test
import java.io.File
import kotlin.random.Random

/**
 * Writes what Kotlin's Random and the game rules produce for fixed seeds, to web/src/games/golden.json.
 * The web app's tests (web/src/games/golden.test.mjs) must reproduce every number, so both of you
 * get the very same round on Android and on the iPhone web app. Re-run this when the rules change.
 */
class GoldenVectorsTest {
    @Test fun writeGoldenVectors() {
        val sb = StringBuilder("{\n")
        val longSeeds = listOf(0L, 1L, 7L, 12345L, 2147483647L, 2147483647L * 1009 + 17, 5_000_000_000L, -5L)
        sb.append("\"long\": [\n")
        longSeeds.forEachIndexed { k, s ->
            val r = Random(s)
            val ints = List(8) { r.nextInt() }
            val bounds = listOf(2, 3, 4, 7, 10, 52, 64, 100, 104, 1000, 100000)
            val bounded = bounds.map { b -> List(6) { r.nextInt(b) } }
            val floats = List(6) { r.nextFloat() }
            val bools = List(6) { r.nextBoolean() }
            val shuf = (0 until 12).shuffled(Random(s))
            val shuf52 = (0 until 104).map { it % 52 }.shuffled(Random(s)).take(20)
            sb.append("  {\"seed\": $s, \"ints\": $ints, \"bounds\": $bounds, \"bounded\": $bounded, \"floats\": $floats, \"bools\": $bools, \"shuf\": $shuf, \"shuf52\": $shuf52}")
            sb.append(if (k < longSeeds.lastIndex) ",\n" else "\n")
        }
        sb.append("],\n\"int\": [\n")
        val intSeeds = listOf(0, 1, 42, -3, 2147483647)
        intSeeds.forEachIndexed { k, s ->
            val r = Random(s)
            sb.append("  {\"seed\": $s, \"ints\": ${List(6) { r.nextInt() }}, \"b10\": ${List(6) { r.nextInt(10) }}}")
            sb.append(if (k < intSeeds.lastIndex) ",\n" else "\n")
        }
        sb.append("],\n\"rules\": {\n")
        val seeds = listOf(3L, 987654321L, 2147483000L)
        val grid = seeds.flatMap { s -> (0..14 step 2).map { r -> "\"$s/$r\": ${GlowGrid.pattern(s, r, 0).toList().sorted()}" } +
            listOf("\"$s/3a1\": ${GlowGrid.pattern(s, 3, 1).toList().sorted()}") }
        sb.append("\"grid\": {${grid.joinToString(",")}},\n")
        val gates = seeds.flatMap { s -> listOf(0, 1, 7, 8, 9, 16, 40).map { i -> "\"$s/$i\": [${TwoGates.gates(s, i).first}, ${TwoGates.gates(s, i).second}, ${TwoGates.goesLeft(s, i)}, ${TwoGates.shifted(s, i)}]" } }
        sb.append("\"gates\": {${gates.joinToString(",")}},\n")
        val candles = seeds.map { s -> "\"$s\": {\"start\": ${Candles.start(s)}, \"burn\": ${(0 until 6).map { Candles.burnPerSecond(s, it, 20_000) }}}" }
        sb.append("\"candles\": {${candles.joinToString(",")}}\n}\n}\n")
        File("D:/RandD/Android Apps/Tandem App/Tandem/web/src/games/golden.json").writeText(sb.toString())
    }
}
