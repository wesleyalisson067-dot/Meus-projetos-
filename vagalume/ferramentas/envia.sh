# envia.sh "título" arquivo-do-corpo : commit já feito; envia o ramo, junta ao main e confere
cd /home/user/Meus-projetos-; R=repos/wesleyalisson067-dot/Meus-projetos-; BR=claude/exciting-gates-hk21f4
echo "fora do vagalume: $(git diff --name-only origin/main...HEAD | grep -vcE '^(vagalume/|docs/superpowers/)')"; echo "segredos: $(git diff --name-only origin/main...HEAD | grep -cE '\.(p12|apk|jks|zip)$')"
git push -q -u origin $BR && N=$(gh api -X POST $R/pulls -f title="$1" -f head=$BR -f base=main -F body=@$2 --jq .number) && echo PR $N; sleep 4
gh api -X PUT $R/pulls/$N/merge -f merge_method=merge --jq '.merged'; git fetch -q origin main; git show origin/main:vagalume/3d.html | cmp - vagalume/3d.html && echo "main atualizado"; git merge -q --ff-only origin/main
