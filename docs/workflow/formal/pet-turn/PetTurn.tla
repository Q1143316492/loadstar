---------- MODULE PetTurn ----------
\* 桌宠大脑的「一轮」状态机，抽象自 agent/server/pet-brain/brain.py。
\*
\* 对得上代码的地方：
\*   StartTurn  ↔ run_turn 开头：_reset_turn_state() 之后进入 running
\*   ToolCall   ↔ CountingTools.execute：calls += 1，超过 MAX_TOOL_CALLS 就 _request_limit
\*   Chat       ↔ followup 返回、一次工具都没调，_done_reason() 给 "stop"
\*   Cancel     ↔ request_cancel()：_cancel_requested = True，回合以 "aborted" 结束
\*   Done 的 reason ↔ _done_reason() 的三段判断
\*
\* 对不上的地方（刻意的抽象）：
\*   - 模型里的 ownCalls 在代码里没有对应变量：代码只记 CountingTools.calls。
\*     ownCalls 是「这一轮自己调了几次」，用来把性质说出来。
\*   - 模型只有一次工具调用一种动作，不区分 read/grep/glob；上限只看次数。
\*   - 墙钟（TURN_WALL_CLOCK_S）与工具上限合并成同一个 "limit" 出口。
\*
\* ResetPerTurn 是这个模型唯一的开关：
\*   FALSE = 计数器随 Brain 实例存活（当前代码）
\*   TRUE  = 每轮开头清零（代码本该如此）

EXTENDS Naturals, TLC

CONSTANTS MAX_CALLS,   \* 对应 brain.MAX_TOOL_CALLS = 20
          ResetPerTurn \* 见上

VARIABLES
  phase,      \* "idle" | "running"
  counter,    \* CountingTools.calls 的值
  ownCalls,   \* 本轮自己调了几次工具（虚拟，用来表达性质）
  reason      \* 最近一轮的 done.reason："none" | "stop" | "limit" | "aborted"

vars == <<phase, counter, ownCalls, reason>>

Init ==
  /\ phase = "idle"
  /\ counter = 0
  /\ ownCalls = 0
  /\ reason = "none"

\* 人发一句话，开一轮。
StartTurn ==
  /\ phase = "idle"
  /\ phase' = "running"
  /\ ownCalls' = 0
  /\ counter' = IF ResetPerTurn THEN 0 ELSE counter
  /\ reason' = "none"

\* 模型要了一次工具。计数器越过上限的那一次，回合当场结束。
ToolCall ==
  /\ phase = "running"
  /\ counter < MAX_CALLS + 2          \* 有界：撞过上限就会结束回合，不需要再涨
  /\ counter' = counter + 1
  /\ ownCalls' = ownCalls + 1
  /\ IF counter' > MAX_CALLS
       THEN phase' = "idle" /\ reason' = "limit"
       ELSE phase' = "running" /\ reason' = reason

\* 这一轮没调工具，正常说完。
Chat ==
  /\ phase = "running"
  /\ phase' = "idle"
  /\ reason' = "stop"
  /\ UNCHANGED <<counter, ownCalls>>

\* 用户按了停止。
Cancel ==
  /\ phase = "running"
  /\ phase' = "idle"
  /\ reason' = "aborted"
  /\ UNCHANGED <<counter, ownCalls>>

Next == StartTurn \/ ToolCall \/ Chat \/ Cancel

Spec == Init /\ [][Next]_vars

\* ---------------------------------------------------------------
\* 要验的性质：判「太长」必须是这一轮自己的工具调用撞的。
\* ---------------------------------------------------------------
\* 平白的话：桌宠说「这一轮太长，我先停了」，只能是因为这一轮自己调工具
\* 调超了。它不能因为之前几轮攒下的次数，把一句压根没调工具的话判成太长。
\* 用户会碰到的样子：连着问了七八个问题之后，之后每一句（哪怕只是「在吗」）
\* 都立刻回「这一轮太长」。
LimitWasSelfInflicted ==
  reason = "limit" => ownCalls > MAX_CALLS

\* 顺带的两条，用来确认模型本身没写歪（它们不该失败）。
\* 一轮结束时，reason 必是三种之一，不会是 "none"。
FinishedHasReason ==
  phase = "idle" /\ counter # 0 => reason # "none"

=============================================================================
