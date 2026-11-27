-- ============================================================
-- O relatorio parou de se contradizer
-- ============================================================
--
-- Em 20261128000006 eu fiz o relatorio descontar devolucoes — mas so do
-- TOTAL. A quebra por forma de pagamento e o top de produtos continuaram
-- brutos. Resultado na tela, com uma venda de R$ 23,98 inteiramente
-- devolvida:
--
--   cartao do topo:  Receita R$ 0,00    Lucro R$ 0,00
--   logo abaixo:     Dinheiro R$ 23,98  UNI-BALL receita R$ 23,98
--
-- A mesma tela dizendo as duas coisas. Um numero que se contradiz e pior
-- que um numero errado: ele destroi a confianca no relatorio inteiro.
--
-- Agora as tres partes descontam. O estorno sai da forma em que foi
-- devolvido, e o produto devolvido sai da quantidade, da receita e do
-- custo do item.
-- ============================================================

create or replace function public.dre_report(
  p_start timestamptz,
  p_end   timestamptz
)
returns jsonb
language sql
stable
set search_path = public
as $$
  with sales_in_period as (
    select s.id, s.total_amount, s.discount_amount, s.payment_method
      from public.sales s
     where s.created_at >= p_start
       and s.created_at <= p_end
  ),
  items as (
    select
      coalesce(p.name, 'Produto removido') as name,
      -- Produto devolvido nao foi vendido: sai da quantidade, da receita
      -- e do custo. Subconsulta por item para nao multiplicar as somas.
      si.quantity - coalesce(ri.devolvido, 0)                 as quantity,
      si.subtotal - coalesce(ri.devolvido, 0) * si.unit_price as revenue,
      (si.quantity - coalesce(ri.devolvido, 0)) * si.unit_cost as cost
    from public.sale_items si
    join sales_in_period s on s.id = si.sale_id
    left join public.products p on p.id = si.product_id
    left join lateral (
      select sum(x.quantity) as devolvido
        from public.sale_return_items x
       where x.sale_item_id = si.id
    ) ri on true
  ),
  devolucoes as (
    -- Duas subconsultas escalares, e nao um join unico: juntar
    -- sale_returns com sale_return_items multiplicaria o total_amount
    -- pelo numero de itens. Mesmo cuidado do 20260615000002.
    select
      coalesce((
        select sum(r.total_amount) from public.sale_returns r
         where r.created_at >= p_start and r.created_at <= p_end
      ), 0) as returned_revenue,
      coalesce((
        select sum(ri.quantity * si.unit_cost)
          from public.sale_return_items ri
          join public.sale_returns r on r.id = ri.return_id
          join public.sale_items si on si.id = ri.sale_item_id
         where r.created_at >= p_start and r.created_at <= p_end
      ), 0) as returned_cost
  ),
  totals as (
    select
      coalesce((select sum(total_amount)    from sales_in_period), 0)
        - (select returned_revenue from devolucoes)                   as revenue,
      coalesce((select sum(discount_amount) from sales_in_period), 0) as discounts,
      -- `items` ja desconta o devolvido, entao nao se subtrai de novo.
      coalesce((select sum(cost)            from items), 0)           as cost,
      (select count(*) from sales_in_period)                          as sales_count,
      (select returned_revenue from devolucoes)                       as returns
  ),
  by_payment as (
    -- Desconta o estorno NA FORMA em que ele foi devolvido. Sem isto a
    -- tela se contradizia: "Receita R$ 0,00" no cartao de cima e
    -- "Dinheiro R$ 23,98" na quebra logo abaixo.
    select jsonb_object_agg(
             metodo,
             jsonb_build_object('revenue', revenue, 'count', cnt)
           ) as data
    from (
      select
        coalesce(v.payment_method, d.refund_method) as metodo,
        coalesce(v.revenue, 0) - coalesce(d.devolvido, 0) as revenue,
        coalesce(v.cnt, 0) as cnt
      from (
        select sp.method as payment_method,
               sum(sp.amount) as revenue,
               count(distinct s.id) as cnt
          from public.sale_payments sp
          join sales_in_period s on s.id = sp.sale_id
         group by sp.method
      ) v
      full outer join (
        select r.refund_method, sum(r.total_amount) as devolvido
          from public.sale_returns r
         where r.created_at >= p_start and r.created_at <= p_end
         group by r.refund_method
      ) d on d.refund_method = v.payment_method
    ) p
  ),
  top_products as (
    select coalesce(jsonb_agg(row_to_json(t)::jsonb order by t.revenue desc), '[]'::jsonb) as data
    from (
      select
        name,
        sum(revenue)  as revenue,
        sum(cost)     as cost,
        sum(quantity) as quantity,
        sum(revenue) - sum(cost) as profit,
        case when sum(revenue) > 0
             then ((sum(revenue) - sum(cost)) / sum(revenue)) * 100
             else 0 end as margin
      from items
      group by name
      -- Produto inteiramente devolvido nao e "mais vendido": sem este
      -- filtro ele aparecia na lista com 0 unidades e R$ 0,00.
      having sum(quantity) > 0
      order by sum(revenue) desc limit 10
    ) t
  )
  select jsonb_build_object(
    'revenue',     totals.revenue,
    'discounts',   totals.discounts,
    'cost',        totals.cost,
    'grossProfit', totals.revenue - totals.cost,
    'grossMargin', case when totals.revenue > 0
                        then ((totals.revenue - totals.cost) / totals.revenue) * 100
                        else 0 end,
    'salesCount',  totals.sales_count,
    -- Devolucoes ja estao descontadas de revenue e de cost. Este campo
    -- existe para a tela poder MOSTRAR quanto voltou, em vez de o numero
    -- simplesmente encolher sem explicacao.
    'returns',     totals.returns,
    'byPayment',   coalesce(by_payment.data, '{}'::jsonb),
    'topProducts', top_products.data
  )
  from totals, by_payment, top_products;
$$;

grant execute on function public.dre_report(timestamptz, timestamptz) to authenticated;
