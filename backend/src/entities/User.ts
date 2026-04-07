import { Entity, ObjectIdColumn, ObjectId, Column } from "typeorm";

@Entity("users")
export class User {
  @ObjectIdColumn()
  id!: ObjectId;

  @Column()
  username!: string;

  @Column()
  password!: string;

  @Column()
  email!: string;

  @Column({ type: "int", default: 0 })
  totalScore!: number;

  @Column({ type: "int", default: 1 })
  level!: number;

  @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
  createdAt!: Date;
}