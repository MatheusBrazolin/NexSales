import { createClient } from '@/lib/supabase/server'
import { CategoryManager } from './category-manager'
import { requireAdmin } from '@/lib/auth/roles'

export default async function CategoriasPage() {
  await requireAdmin()
  const supabase = await createClient()

  // Conta quantos produtos ativos usam cada categoria. Sem isso a tela
  // oferecia excluir oito categorias sem dizer qual estava em uso — e o
  // dono não tinha como saber qual dava para apagar.
  const [{ data: categories }, { data: produtos }] = await Promise.all([
    supabase.from('categories').select('*').order('name'),
    supabase.from('products').select('category_id').eq('is_active', true),
  ])

  const emUso = new Map<string, number>()
  for (const p of produtos ?? []) {
    if (p.category_id) emUso.set(p.category_id, (emUso.get(p.category_id) ?? 0) + 1)
  }

  return (
    <div className="flex h-full min-h-0 max-w-xl flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight">Categorias</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Gerencie as categorias de produtos</p>
      </div>

      <CategoryManager
        initialCategories={categories ?? []}
        productCounts={Object.fromEntries(emUso)}
      />
    </div>
  )
}
