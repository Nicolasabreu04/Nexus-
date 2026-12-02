"""Mostra no terminal o que está gravado no banco e na pasta de arquivos.

    npm run api:banco

Serve para conferir, depois de usar o sistema, que usuários, notas, histórico e
arquivos renomeados foram realmente armazenados. Pode rodar com a API ligada
(só lê). Para olhar as tabelas com mais detalhe, abra o arquivo
backend/dados/nexus-nf.db no programa "DB Browser for SQLite".
"""

from sqlalchemy import func, select

from app.core.armazenamento import obter_armazenamento
from app.core.config import obter_configuracoes
from app.db.sessao import SessaoLocal
from app.modelos import Documento, Evento, Filial, Fornecedor, Lote, ModeloNomenclatura, Usuario


def _titulo(texto: str) -> None:
    print(f"\n=== {texto} " + "=" * max(0, 60 - len(texto)))


def mostrar() -> None:
    config = obter_configuracoes()
    armazenamento = obter_armazenamento()
    print("Banco:", config.url_banco)
    print("Arquivos:", config.pasta_arquivos)

    with SessaoLocal() as s:
        _titulo("Totais")
        for nome, modelo in (
            ("Usuários", Usuario),
            ("Filiais", Filial),
            ("Fornecedores", Fornecedor),
            ("Documentos (notas)", Documento),
            ("Eventos no histórico", Evento),
            ("Lotes", Lote),
            ("Versões do layout", ModeloNomenclatura),
        ):
            print(f"  {nome:<24} {s.scalar(select(func.count()).select_from(modelo))}")

        _titulo("Usuários")
        for u in s.scalars(select(Usuario).order_by(Usuario.criado_em)):
            situacao = "ativo" if u.ativo else "desativado"
            print(f"  {u.nome:<28} {u.email:<34} {u.perfil:<15} {situacao}")

        _titulo("Últimas 10 notas")
        for d in s.scalars(select(Documento).order_by(Documento.recebido_em.desc()).limit(10)):
            arquivo = "arquivo OK" if armazenamento.existe(d.arquivo_caminho) else "sem arquivo"
            print(f"  NF {d.numero_nf:<8} {d.status:<15} {d.responsavel or '—':<22} {arquivo}")
            print(f"      {d.nome_final or '(ainda sem nome final)'}")
            if d.arquivo_caminho:
                print(f"      guardado em: {d.arquivo_caminho}")

        _titulo("Últimos 15 eventos do histórico")
        fuso = config.fuso
        for e in s.scalars(select(Evento).order_by(Evento.ocorrido_em.desc()).limit(15)):
            quando = e.ocorrido_em.astimezone(fuso).strftime("%d/%m %H:%M")
            print(f"  {quando}  NF {e.numero_nf:<8} {e.operacao:<19} {e.responsavel:<20} {e.detalhe[:60]}")

    _titulo("Arquivos guardados (DOCUMENTOS/ÁREA/FILIAL)")
    raiz = config.pasta_arquivos / "DOCUMENTOS"
    arquivos = sorted(raiz.rglob("*.*")) if raiz.exists() else []
    for caminho in arquivos[:30]:
        print("  ", caminho.relative_to(config.pasta_arquivos).as_posix())
    if len(arquivos) > 30:
        print(f"   … e mais {len(arquivos) - 30} arquivo(s)")
    if not arquivos:
        print("   (nenhum arquivo ainda)")


if __name__ == "__main__":
    mostrar()
