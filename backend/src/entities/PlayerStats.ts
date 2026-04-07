import { Entity, ObjectIdColumn, ObjectId, Column } from "typeorm";

@Entity("player_stats")
export class PlayerStats {
  @ObjectIdColumn()
  id!: ObjectId;

  @Column()
  username!: string;

  @Column({ type: "int", default: 0 })
  totalGames!: number;

  @Column({ type: "int", default: 0 })
  totalWins!: number;

  @Column({ type: "int", default: 0 })
  totalLosses!: number;

  @Column({ type: "int", default: 0 })
  totalScore!: number;

  @Column({ type: "int", default: 0 })
  totalCorrectAnswers!: number;
}