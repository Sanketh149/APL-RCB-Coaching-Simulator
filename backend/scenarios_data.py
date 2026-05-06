"""
Hardcoded IPL scenario seed data for the RCB Coaching Simulator.
Each dict maps directly to the Scenario model columns.
"""

SCENARIOS = [
    # ── POWERPLAY (overs 1-6) ──────────────────────────────────────────
    {
        "match_phase": "powerplay",
        "over_number": 1,
        "wickets": 0,
        "run_rate": 6.0,
        "required_rate": 8.5,
        "bowler_economy": 6.0,
        "situation_description": (
            "RCB are batting first at Chinnaswamy against MI. "
            "The new ball is swinging heavily under overcast skies and Bumrah is steaming in. "
            "Kohli and du Plessis are at the crease with field restrictions in play."
        ),
        "captain_decision": "Attack the powerplay with aggressive shot selection on the off-side where the field is up.",
        "correct_reasoning": (
            "Under fielding restrictions only 2 fielders are allowed outside the 30-yard circle. "
            "Despite swing, RCB must accumulate runs aggressively in the powerplay to set a challenging total. "
            "Targeting the off-side gap and using the depth of the crease to nullify the swing is the optimal approach."
        ),
        "decision_type": "batting_strategy",
    },
    {
        "match_phase": "powerplay",
        "over_number": 3,
        "wickets": 2,
        "run_rate": 5.3,
        "required_rate": 9.2,
        "bowler_economy": 5.3,
        "situation_description": (
            "RCB have lost both openers inside 3 overs chasing 175 against CSK. "
            "Kohli walks in at number 3 with the team reeling at 16/2. "
            "Jadeja is bowling into the rough from around the wicket and the pressure is immense."
        ),
        "captain_decision": "Consolidate for 2 overs, rotating strike and taking singles, then accelerate from over 5.",
        "correct_reasoning": (
            "Two early wickets in a powerplay chase demands rebuilding. "
            "Sacrificing a few dot balls to settle Kohli and the new batter is better than risking a third wicket. "
            "The required rate jump is manageable once the field spreads in the death overs."
        ),
        "decision_type": "batting_strategy",
    },
    {
        "match_phase": "powerplay",
        "over_number": 2,
        "wickets": 0,
        "run_rate": 9.5,
        "required_rate": 9.5,
        "bowler_economy": 9.5,
        "situation_description": (
            "RCB are bowling first and the opposition opener is smashing everything through the covers. "
            "The bowler's economy is already 9.5 in just the second over with the field up in powerplay. "
            "Siraj has gone for 14 in his first over and RCB need to stem the flow immediately."
        ),
        "captain_decision": "Bring Hazlewood around the wicket targeting the stumps with a mid-on and mid-off up.",
        "correct_reasoning": (
            "When an opener is timing the ball too well through the covers, attacking the stumps straight forces them to play more directly. "
            "Hazlewood's seam-up straight deliveries will be harder to hit over mid-on with the restriction saving the boundary. "
            "Changing angles also disrupts the batter's rhythm."
        ),
        "decision_type": "bowling_change",
    },
    {
        "match_phase": "powerplay",
        "over_number": 5,
        "wickets": 3,
        "run_rate": 6.4,
        "required_rate": 10.8,
        "bowler_economy": 7.2,
        "situation_description": (
            "RCB have collapsed to 32/3 in the powerplay at Eden Gardens against KKR. "
            "The required rate has ballooned to 10.8 and Maxwell has just walked in. "
            "Sunil Narine is bowling with sharp turn and the pitch is assisting spinners heavily."
        ),
        "captain_decision": "Maxwell to go after Narine immediately — sweep and slog-sweep to disrupt his rhythm.",
        "correct_reasoning": (
            "With 3 wickets down and a high required rate, blocking Narine is not viable — RCB need boundaries. "
            "Maxwell's unorthodox sweep shots against spin nullify the turn and keep the scoreboard moving. "
            "Putting pressure back on Narine early forces KKR to reassess their bowling plans."
        ),
        "decision_type": "batting_strategy",
    },
    {
        "match_phase": "powerplay",
        "over_number": 4,
        "wickets": 1,
        "run_rate": 7.0,
        "required_rate": 8.0,
        "bowler_economy": 6.5,
        "situation_description": (
            "RCB are bowling in the powerplay and have just taken the first wicket on the last ball of over 3. "
            "The new batter coming in is a right-hander who struggles against the short ball. "
            "The field is still restricted and RCB need to press the advantage immediately."
        ),
        "captain_decision": "Set a fine leg and a square leg to trap the new batter with a short-pitched barrage.",
        "correct_reasoning": (
            "A new batter against short-pitched bowling in the powerplay with only 2 fielders outside is vulnerable. "
            "The fine leg and square leg absorb the pull and the batter is under pressure to score without being dismissed. "
            "This field change immediately puts the new batter under psychological pressure."
        ),
        "decision_type": "field_change",
    },

    # ── MIDDLE OVERS (7-15) ────────────────────────────────────────────
    {
        "match_phase": "middle",
        "over_number": 8,
        "wickets": 2,
        "run_rate": 7.8,
        "required_rate": 9.5,
        "bowler_economy": 8.1,
        "situation_description": (
            "RCB are chasing 185 and at 62/2 after 8 overs with the run rate above 9. "
            "The opposition has brought on their best spinner in the middle overs. "
            "Kohli is well set at 35 but his partner has consumed 18 balls for just 12 runs."
        ),
        "captain_decision": "Send a message to rotate the strike — keep the slower batter on strike only against pace.",
        "correct_reasoning": (
            "A batter consuming dot balls in the middle overs when a required rate of 9.5 is needed is detrimental. "
            "Keeping Kohli on strike against the spinner allows him to dominate, while the slower batter can still score against pace. "
            "Strike rotation is the key tactical lever in the middle overs."
        ),
        "decision_type": "batting_strategy",
    },
    {
        "match_phase": "middle",
        "over_number": 10,
        "wickets": 1,
        "run_rate": 8.5,
        "required_rate": 8.2,
        "bowler_economy": 6.8,
        "situation_description": (
            "RCB are on top at 85/1 after 10 overs chasing 165. The required rate is below current run rate. "
            "The opposition captain is rotating three spinners every other over to dry up runs. "
            "Kohli is on 48 off 35 balls and looking to accelerate."
        ),
        "captain_decision": "Continue the current tempo — no need to force it, let the required rate erode naturally.",
        "correct_reasoning": (
            "When the required rate is below the current run rate and a set batter is in, forcing acceleration risks wickets. "
            "RCB are ahead of the game; the opposition's defensive bowling is already failing. "
            "Keeping wickets in hand for the death overs is strategically superior."
        ),
        "decision_type": "batting_strategy",
    },
    {
        "match_phase": "middle",
        "over_number": 12,
        "wickets": 3,
        "run_rate": 7.2,
        "required_rate": 10.5,
        "bowler_economy": 7.9,
        "situation_description": (
            "RCB have lost three wickets in the middle overs and the required rate has shot up to 10.5. "
            "Maxwell comes in at number 5 with 8 overs to go and RCB needing 84 more. "
            "The opposition is bowling a combination of off-spin and medium pace."
        ),
        "captain_decision": "Maxwell to target the mid-wicket boundary on the first ball of every over to reset the asking rate.",
        "correct_reasoning": (
            "Maxwell's ability to clear the boundary from ball one of an over is unmatched. "
            "Attacking the first ball forces the opposition captain to spread the field immediately, creating gaps for the rest of the over. "
            "At 10.5 required rate, calculated aggression is the only viable option."
        ),
        "decision_type": "batting_strategy",
    },
    {
        "match_phase": "middle",
        "over_number": 9,
        "wickets": 2,
        "run_rate": 8.8,
        "required_rate": 8.0,
        "bowler_economy": 5.5,
        "situation_description": (
            "RCB are bowling and have kept the opposition contained at 79/2 after 9 overs. "
            "Chahal has bowled a magnificent spell of 4-0-22-2 and is due for his final over. "
            "The opposition's danger batter has just come in and is known to target spin."
        ),
        "captain_decision": "Hold Chahal back — use a pace bowler for this over and save Chahal for overs 14-15 when the danger batter is set.",
        "correct_reasoning": (
            "Deploying your best spinner against a fresh batter who targets spin is unnecessary risk. "
            "Let the danger batter use a few balls to get set, then introduce Chahal when the pressure of a lower economy target is greater. "
            "Saving his final over for the later middle overs is tactically astute."
        ),
        "decision_type": "bowling_change",
    },
    {
        "match_phase": "middle",
        "over_number": 14,
        "wickets": 4,
        "run_rate": 8.0,
        "required_rate": 9.3,
        "bowler_economy": 9.8,
        "situation_description": (
            "RCB are bowling and the opposition has accelerated sharply after the 12th over. "
            "The current bowler's economy rate is 9.8 and he has been hit for three consecutive boundaries. "
            "Siraj has two overs remaining and the opposition needs 65 in the last 6 overs."
        ),
        "captain_decision": "Bring Siraj back immediately and set a 5-4 field targeting the stumps with yorkers.",
        "correct_reasoning": (
            "A bowler leaking runs at 9.8 economy in the 14th over must be changed immediately to prevent the target becoming unreachable. "
            "Siraj's yorker accuracy at the death is the best weapon RCB have. "
            "A 5-4 attacking field still saves boundaries while the yorker limits scoring options."
        ),
        "decision_type": "bowling_change",
    },
    {
        "match_phase": "middle",
        "over_number": 11,
        "wickets": 1,
        "run_rate": 9.1,
        "required_rate": 7.5,
        "bowler_economy": 6.2,
        "situation_description": (
            "RCB are batting and well ahead of the required rate at 100/1 after 11 overs. "
            "The next three overs feature the opposition's best spinner who has a tournament economy of 6.2. "
            "The RCB strategy team suggests batting conservatively through this phase."
        ),
        "captain_decision": "Use these three spin overs for accumulation — rotate strike, play the gaps, target 12-15 runs per over.",
        "correct_reasoning": (
            "Being 15+ runs ahead of par means RCB can afford to accumulate against quality spin. "
            "Targeting 12-15 runs per over still maintains run rate advantage while preserving wickets. "
            "The risk-reward of attacking quality spin on a turning pitch is not worth it when you are ahead."
        ),
        "decision_type": "batting_strategy",
    },

    # ── DEATH OVERS (16-20) ────────────────────────────────────────────
    {
        "match_phase": "death",
        "over_number": 17,
        "wickets": 2,
        "run_rate": 10.5,
        "required_rate": 12.0,
        "bowler_economy": 10.5,
        "situation_description": (
            "RCB need 48 runs in the last 4 overs with 8 wickets in hand — a seemingly comfortable position. "
            "Maxwell and de Villiers are batting and the opposition has only two specialist death bowlers. "
            "Their third-choice death bowler — a medium-pacer with a tournament economy of 10.5 — is due to bowl."
        ),
        "captain_decision": "Target the weak death bowler aggressively — aim for 18-20 runs from his over.",
        "correct_reasoning": (
            "Targeting a high-economy bowler in the death overs is efficient use of batting power. "
            "18-20 from his over makes the required rate manageable for the specialist death bowlers. "
            "Maxwell and de Villiers are best placed to execute this plan."
        ),
        "decision_type": "batting_strategy",
    },
    {
        "match_phase": "death",
        "over_number": 19,
        "wickets": 5,
        "run_rate": 9.0,
        "required_rate": 18.0,
        "bowler_economy": 9.5,
        "situation_description": (
            "RCB need 36 runs off the last 2 overs and have lost 5 wickets. "
            "The last recognized batter — Maxwell — faces the penultimate over. "
            "The field is spread with a 6-3 saving field and Rashid Khan is bowling."
        ),
        "captain_decision": "Maxwell to hit every ball over the infield — prioritize sixes over fours.",
        "correct_reasoning": (
            "Against Rashid Khan with a 6-3 field, hitting over the top is the only way to score freely. "
            "At 18 rpo required, fours are not enough — only sixes change the equation. "
            "Maxwell's ability to clear the boundary against leg-spin with power hitting makes this the only viable option."
        ),
        "decision_type": "batting_strategy",
    },
    {
        "match_phase": "death",
        "over_number": 18,
        "wickets": 6,
        "run_rate": 11.2,
        "required_rate": 14.5,
        "bowler_economy": 11.2,
        "situation_description": (
            "RCB are bowling in the 18th over defending 165 and the opposition has accelerated dangerously. "
            "The opposition needs 42 in the last 3 overs with 4 wickets remaining. "
            "Siraj is the in-form bowler but has already bowled 3 overs — his last is held for over 20."
        ),
        "captain_decision": "Use a wide yorker line to the left-hander and a full toss targeting the stumps for the right-hander.",
        "correct_reasoning": (
            "In the death overs, the wide yorker to left-handers exploits the angle and limits clean hitting. "
            "Right-handers facing a full delivery straight at the stumps are forced to play straight — reducing six-hitting opportunities. "
            "This field combination maximizes dot ball probability while keeping the required rate high."
        ),
        "decision_type": "bowling_change",
    },
    {
        "match_phase": "death",
        "over_number": 20,
        "wickets": 7,
        "run_rate": 10.8,
        "required_rate": 22.0,
        "bowler_economy": 11.5,
        "situation_description": (
            "Last over of the match — RCB defending 175, opposition needs 22 to win with 3 wickets remaining. "
            "Siraj has the ball and will bowl the last over. "
            "The crease has two lower-order batters and the crowd at Chinnaswamy is deafening."
        ),
        "captain_decision": "Siraj to bowl yorkers to the stumps for the first 4 balls, then a short ball 5th, yorker 6th.",
        "correct_reasoning": (
            "Lower-order batters struggle most against accurate yorkers at the stumps under pressure. "
            "The variation of a 5th-ball bouncer breaks their rhythm if they are somehow connecting with the yorkers. "
            "This planned yorker-heavy approach minimizes boundary balls and forces the impossible required rate higher."
        ),
        "decision_type": "bowling_change",
    },
    {
        "match_phase": "death",
        "over_number": 16,
        "wickets": 3,
        "run_rate": 9.8,
        "required_rate": 10.2,
        "bowler_economy": 8.5,
        "situation_description": (
            "RCB need 51 runs in 5 overs batting first and looking to set a big total. "
            "Maxwell is on 34 off 22 balls and has just hit Bumrah for a six. "
            "Bumrah is set to bowl the 17th over and the field has spread to 6 outside the circle."
        ),
        "captain_decision": "Maxwell to keep attacking Bumrah — back his form and target the 16th-over boundary.",
        "correct_reasoning": (
            "Maxwell is in rhythm and the field is spread. The worst outcome is a dot ball or caught at long-on, but the upside is a six. "
            "At 10.2 required rate RCB need 10+ an over — only Maxwell can deliver that against quality bowling. "
            "Disrupting his momentum with conservative advice is strategically wrong."
        ),
        "decision_type": "batting_strategy",
    },

    # ── CRISIS SCENARIOS ──────────────────────────────────────────────
    {
        "match_phase": "powerplay",
        "over_number": 4,
        "wickets": 3,
        "run_rate": 5.5,
        "required_rate": 11.2,
        "bowler_economy": 6.1,
        "situation_description": (
            "RCB are in crisis — 22/3 after 4 overs chasing 190 at the Wankhede. "
            "Three wickets have fallen to inswing from Bumrah and Boult. "
            "Maxwell and de Villiers are the only power hitters remaining and the powerplay ends in 2 overs."
        ),
        "captain_decision": "Maxwell and de Villiers to bat out the powerplay sensibly, then explode from over 7.",
        "correct_reasoning": (
            "At 22/3 losing another wicket in the powerplay to aggressive batting would be catastrophic. "
            "The mandatory field restriction ends at over 6 — after that the field spreads and scoring is harder. "
            "The strategy is to survive the swing with soft hands and then attack the middle overs with wickets in hand."
        ),
        "decision_type": "batting_strategy",
    },
    {
        "match_phase": "death",
        "over_number": 19,
        "wickets": 2,
        "run_rate": 7.5,
        "required_rate": 22.5,
        "bowler_economy": 8.0,
        "situation_description": (
            "RCB are bowling first and the opposition needs 45 in 2 overs — an impossible chase on paper. "
            "However the batter at the crease is David Miller who is a T20 legend at finishing. "
            "RCB need to prevent a miracle with a 7-2 field — all 7 fielders saving the boundary."
        ),
        "captain_decision": "Maintain the yorker length — do not bowl short even to Miller who is known to pull.",
        "correct_reasoning": (
            "Against a tail-ender paired with Miller, the logic is to dismiss the tail first with full deliveries. "
            "Miller's pull shot is well-known but a perfectly executed yorker even Miller cannot hit for six. "
            "Short balls to Miller risk the pull-over-square-leg for maximum — the yorker is safer."
        ),
        "decision_type": "bowling_change",
    },
    {
        "match_phase": "middle",
        "over_number": 13,
        "wickets": 5,
        "run_rate": 7.2,
        "required_rate": 12.8,
        "bowler_economy": 7.8,
        "situation_description": (
            "RCB are batting in a playoff game and have collapsed from 95/1 to 95/5 in 3 balls. "
            "The tail end has effectively started — number 7 is a bowling allrounder with a batting average of 14. "
            "Dinesh Karthik — RCB's designated finisher — is at the other end but is on strike."
        ),
        "captain_decision": "Karthik to focus on keeping strike and targeting boundaries; accept the number 7's defensive role.",
        "correct_reasoning": (
            "In a five-wicket collapse scenario, preserving Karthik's wicket is paramount. "
            "Karthik as the finisher can make 40+ from 20 balls — the number 7 needs to survive and rotate. "
            "Accepting a 7-8 run per over rate from the number 7 while Karthik attacks is the most efficient split-role strategy."
        ),
        "decision_type": "batting_strategy",
    },

    # ── RCB-SPECIFIC ICONIC SCENARIOS ─────────────────────────────────
    {
        "match_phase": "powerplay",
        "over_number": 2,
        "wickets": 0,
        "run_rate": 10.5,
        "required_rate": 9.8,
        "bowler_economy": 10.5,
        "situation_description": (
            "Kohli is in sublime form — he has already hit 21 off 8 balls in the second over at Chinnaswamy. "
            "The opposition captain is considering a bowling change to stop the carnage. "
            "The powerplay field restriction means only 2 fielders are outside — every gap is open."
        ),
        "captain_decision": "No bowling change — let Kohli continue against the same bowler and rotate the non-striker.",
        "correct_reasoning": (
            "A bowler change disrupts your own plans more than the batter's rhythm when the batter is in this form. "
            "Kohli in powerplay form against a rattled bowler is the best outcome RCB can hope for. "
            "Capitalizing on the powerplay restriction is more important than protecting one bowler's figures."
        ),
        "decision_type": "bowling_change",
    },
    {
        "match_phase": "death",
        "over_number": 17,
        "wickets": 4,
        "run_rate": 9.5,
        "required_rate": 11.8,
        "bowler_economy": 9.5,
        "situation_description": (
            "Maxwell walks in to bat in the 17th over at Chinnaswamy with RCB needing 47 in 4 overs. "
            "The opposition has four fielders on the boundary and two men up protecting the inner circle. "
            "Maxwell is known to be one of the best death batters in T20 history."
        ),
        "captain_decision": "Maxwell to go aerial from ball one — target the long-on and mid-wicket boundary.",
        "correct_reasoning": (
            "A 11.8 required rate means RCB need more than two sixes per over. "
            "Maxwell's unique ability to hit against the spin and clear all parts of the ground makes an aerial approach optimal. "
            "The two men up in the inner circle present the perfect gap for a lofted drive over extra cover."
        ),
        "decision_type": "batting_strategy",
    },
    {
        "match_phase": "death",
        "over_number": 18,
        "wickets": 7,
        "run_rate": 10.2,
        "required_rate": 9.5,
        "bowler_economy": 8.8,
        "situation_description": (
            "Siraj is bowling the 18th over defending 172 and the opposition needs 29 in 3 overs. "
            "A set batter is facing who has already hit Siraj for a six earlier in the innings. "
            "The Chinnaswamy crowd is at fever pitch and Siraj needs to deliver under immense pressure."
        ),
        "captain_decision": "Siraj to vary pace — mix yorkers with a slower ball off-cutter to keep the batter guessing.",
        "correct_reasoning": (
            "When a batter has already timed the pace bowler well, pace variation is the primary weapon. "
            "The slower ball off-cutter at 115 kph after a 140 kph yorker is almost impossible to time. "
            "Variation at the death is more effective than pace alone, especially at Chinnaswamy's flat pitch."
        ),
        "decision_type": "bowling_change",
    },
]
