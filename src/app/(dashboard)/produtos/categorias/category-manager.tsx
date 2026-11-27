'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Plus, Trash2, Tags } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { createCategory, deleteCategory } from './actions'
import type { Category } from '@/types/database'

interface CategoryManagerProps {
  initialCategories: Category[]
  /** Quantos produtos ativos usam cada categoria, por id. */
  productCounts?: Record<string, number>
}

export function CategoryManager({ initialCategories, productCounts = {} }: CategoryManagerProps) {
  const [categories, setCategories] = useState(initialCategories)
  const [newName, setNewName] = useState('')
  const [isAdding, setIsAdding] = useState(false)

  async function handleAdd() {
    if (!newName.trim()) return
    setIsAdding(true)

    const result = await createCategory(newName.trim())
    if (result?.error) {
      toast.error(result.error)
    } else {
      toast.success('Categoria criada')
      setNewName('')
      // Optimistic — page will revalidate
    }
    setIsAdding(false)
  }

  async function handleDelete(id: string, name: string) {
    const result = await deleteCategory(id)
    if (result?.error) {
      toast.error(result.error)
    } else {
      setCategories((prev) => prev.filter((c) => c.id !== id))
      toast.success(`Categoria "${name}" removida`)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Nome da categoria"
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
        />
        <Button onClick={handleAdd} disabled={isAdding || !newName.trim()}>
          <Plus className="h-4 w-4 mr-2" />
          Adicionar
        </Button>
      </div>

      <Card>
        <CardContent className="p-0 divide-y">
          {categories.length === 0 ? (
            <div className="py-10 text-center text-slate-400">
              <Tags className="h-8 w-8 mx-auto mb-2 opacity-40" />
              Nenhuma categoria cadastrada
            </div>
          ) : (
            categories.map((cat) => {
              const usos = productCounts[cat.id] ?? 0
              return (
                <div key={cat.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="min-w-0 truncate text-sm font-medium">{cat.name}</span>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={
                        usos > 0
                          ? 'text-xs text-slate-500 dark:text-slate-400'
                          : 'text-xs text-slate-400 dark:text-slate-500'
                      }
                    >
                      {usos === 0
                        ? 'sem produtos'
                        : `${usos} ${usos === 1 ? 'produto' : 'produtos'}`}
                    </span>
                    {/* Categoria em uso não pode ser excluída pela tela: o
                        banco recusaria, ou os produtos ficariam órfãos. É
                        mais honesto dizer por que do que deixar clicar e
                        mostrar um erro. */}
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={usos > 0}
                      title={
                        usos > 0
                          ? `Em uso por ${usos} produto(s). Troque a categoria deles antes.`
                          : `Excluir ${cat.name}`
                      }
                      className="h-8 w-8 text-red-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-30"
                      onClick={() => handleDelete(cat.id, cat.name)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )
            })
          )}
        </CardContent>
      </Card>
    </div>
  )
}
