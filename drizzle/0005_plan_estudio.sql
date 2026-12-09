CREATE TABLE "dias_estudio" (
	"user_id" uuid NOT NULL,
	"fecha" date NOT NULL,
	"tipo" text NOT NULL,
	"nivel" "nivel" NOT NULL,
	"leccion_id" text,
	"hechas" text[] DEFAULT '{}'::text[] NOT NULL,
	"escena" text DEFAULT '' NOT NULL,
	"explicacion" text DEFAULT '' NOT NULL,
	"escritura" text DEFAULT '' NOT NULL,
	"correcciones" text DEFAULT '' NOT NULL,
	"nota_test" smallint,
	"nota_dictado" smallint,
	"nota_claude" smallint,
	"fallos" text[] DEFAULT '{}'::text[] NOT NULL,
	"cerrado_at" timestamp with time zone,
	CONSTRAINT "dias_estudio_user_id_fecha_pk" PRIMARY KEY("user_id","fecha"),
	CONSTRAINT "dias_estudio_tipo" CHECK (("dias_estudio"."tipo" = 'tema' and "dias_estudio"."leccion_id" is not null) or ("dias_estudio"."tipo" = 'semanal' and "dias_estudio"."leccion_id" is null)),
	CONSTRAINT "dias_estudio_notas" CHECK ("dias_estudio"."nota_test" between 0 and 100 and "dias_estudio"."nota_dictado" between 0 and 100 and "dias_estudio"."nota_claude" between 0 and 100)
);
--> statement-breakpoint
ALTER TABLE "actividad_diaria" DROP CONSTRAINT "actividad_segundos";--> statement-breakpoint
ALTER TABLE "users" DROP CONSTRAINT "users_meta_diaria";--> statement-breakpoint
ALTER TABLE "dias_estudio" ADD CONSTRAINT "dias_estudio_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "actividad_diaria" ADD CONSTRAINT "actividad_segundos" CHECK ("actividad_diaria"."segundos" between 0 and 57600);--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_meta_diaria" CHECK ("users"."meta_diaria_min" in (5, 10, 15, 30, 60, 120, 240, 360, 480));