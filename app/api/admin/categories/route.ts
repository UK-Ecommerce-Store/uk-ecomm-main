import { NextResponse } from "next/server";
import { requireRequestUser } from "@/lib/auth";
import { db, withTransaction } from "@/lib/db";
import { apiError, assertSameOrigin } from "@/lib/http";
import { categorySchema } from "@/lib/validation";

export async function GET(request: Request) {
  try {
    await requireRequestUser(request, ["ADMIN"]);
    const result = await db.query(`SELECT id,name,slug,image_url,description,sort_order AS "sortOrder",active,created_at AS "createdAt",updated_at AS "updatedAt" FROM categories ORDER BY sort_order,name`);
    return NextResponse.json({ data: result.rows.map(row => ({...row, imageUrl: row.image_url})) });
  } catch (error) { return apiError(error); }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await requireRequestUser(request, ["ADMIN"]);
    const input = categorySchema.parse(await request.json());
    const row = await withTransaction(async (client) => {
      const result = await client.query(
        `INSERT INTO categories(name,slug,image_url,description,sort_order,active)
         VALUES ($1,$2,$3,$4,$5,$6)
         RETURNING id,name,slug,image_url,description,sort_order AS "sortOrder",active`,
        [input.name,input.slug,input.imageUrl ?? null,input.description ?? null,input.sortOrder,input.active],
      );
      await client.query(`INSERT INTO audit_logs(actor_id,action,entity_type,entity_id,metadata) VALUES ($1,'CREATE','CATEGORY',$2,$3)`, [actor.id,result.rows[0].id,JSON.stringify({ name: input.name, slug: input.slug })]);
      return {...result.rows[0], imageUrl: result.rows[0].image_url};
    });
    return NextResponse.json({ data: row }, { status: 201 });
  } catch (error) { return apiError(error); }
}

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await requireRequestUser(request, ["ADMIN"]);
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing category id" }, { status: 400 });

    const input = categorySchema.parse(await request.json());
    const row = await withTransaction(async (client) => {
      const result = await client.query(
        `UPDATE categories SET name=$1, slug=$2, image_url=$3, description=$4, sort_order=$5, active=$6, updated_at=now()
         WHERE id=$7
         RETURNING id,name,slug,image_url,description,sort_order AS "sortOrder",active,created_at AS "createdAt",updated_at AS "updatedAt"`,
        [input.name, input.slug, input.imageUrl ?? null, input.description ?? null, input.sortOrder, input.active, id]
      );
      if (result.rowCount === 0) return null;
      await client.query(`INSERT INTO audit_logs(actor_id,action,entity_type,entity_id,metadata) VALUES ($1,'UPDATE','CATEGORY',$2,$3)`, [actor.id,id,JSON.stringify({ name: input.name, slug: input.slug })]);
      return {...result.rows[0], imageUrl: result.rows[0].image_url};
    });
    if (!row) return NextResponse.json({ error: "Category not found" }, { status: 404 });
    return NextResponse.json({ data: row });
  } catch (error) { return apiError(error); }
}
