# Stack-agnostic contract. CI and every agent call these targets, never the stack's tools directly.
# The Foundation epic replaces each recipe with the real command for the chosen stack.
.PHONY: setup dev lint typecheck test e2e build ci

setup dev lint typecheck test e2e build:
	@echo "make $@: not configured yet (the Foundation epic sets this up)"; exit 1

ci: lint typecheck test build e2e
