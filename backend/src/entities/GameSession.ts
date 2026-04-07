import { Entity, ObjectIdColumn, ObjectId, Column } from "typeorm";

export interface CombatResult {
  round: number;
  message: string;
  timestamp: Date;
}

@Entity("game_sessions")
export class GameSession {
  @ObjectIdColumn()
  id!: ObjectId;

  @Column()
  roomId!: string;

  @Column()
  players!: string[];

  @Column({ type: "int", default: 0 })
  currentLevel!: number;

  @Column({ type: "json" })
  combatResults!: CombatResult[];

  @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
  startTime!: Date;

  @Column({ nullable: true })
  endTime?: Date;
}