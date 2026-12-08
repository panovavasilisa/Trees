#pragma once
#include <iostream>
#include <string>
#include <vector>
using namespace std;

namespace BNS {

const int T = 2;

struct Node {
    bool leaf;
    vector<int> keys;
    vector<Node*> c;

    Node(bool leaf) : leaf(leaf) {}
};

class B {
  public:
    B() = default;
    ~B() { Clear(); }

    void Insert(int k) {
        if (contains(root, k)) return;
        if (!root) {
            root = new Node(true);
            root->keys.push_back(k);
            return;
        }
        if ((int)root->keys.size() == 2 * T - 1) {
            Node* s = new Node(false);
            s->c.push_back(root);
            splitChild(s, 0, root);
            int i = (s->keys[0] < k) ? 1 : 0;
            insertNonFull(s->c[i], k);
            root = s;
        } else {
            insertNonFull(root, k);
        }
    }

    void Delete(int k) {
        if (!root) return;
        remove(root, k);
        if (root->keys.empty()) {
            Node* tmp = root;
            if (root->leaf) {
                root = nullptr;
            } else {
                root = root->c[0];
            }
            delete tmp;
        }
    }

    void Clear() {
        clearNode(root);
        root = nullptr;
    }

    string ToJSON() {
        return nodeToJSON(root);
    }

  private:
    Node* root = nullptr;

    void clearNode(Node* p) {
        if (!p) return;
        for (Node* child : p->c) {
            clearNode(child);
        }
        delete p;
    }

    bool contains(Node* p, int k) {
        if (!p) return false;
        int i = 0;
        while (i < (int)p->keys.size() && k > p->keys[i]) i++;
        if (i < (int)p->keys.size() && p->keys[i] == k) return true;
        if (p->leaf) return false;
        return contains(p->c[i], k);
    }

    string nodeToJSON(Node* p) {
        if (!p) return "null";
        string ks = "[";
        for (size_t i = 0; i < p->keys.size(); ++i) {
            if (i > 0) ks += ",";
            ks += to_string(p->keys[i]);
        }
        ks += "]";
        string cs = "[";
        for (size_t i = 0; i < p->c.size(); ++i) {
            if (i > 0) cs += ",";
            cs += nodeToJSON(p->c[i]);
        }
        cs += "]";
        return "{\"keys\":" + ks + ",\"children\":" + cs + "}";
    }

    void splitChild(Node* x, int i, Node* y) {
        Node* z = new Node(y->leaf);
        for (int j = 0; j < T - 1; ++j) {
            z->keys.push_back(y->keys[j + T]);
        }
        if (!y->leaf) {
            for (int j = 0; j < T; ++j) {
                z->c.push_back(y->c[j + T]);
            }
            y->c.resize(T);
        }
        int mid = y->keys[T - 1];
        y->keys.resize(T - 1);
        x->c.insert(x->c.begin() + i + 1, z);
        x->keys.insert(x->keys.begin() + i, mid);
    }

    void insertNonFull(Node* x, int k) {
        int i = (int)x->keys.size() - 1;
        if (x->leaf) {
            x->keys.push_back(0);
            while (i >= 0 && x->keys[i] > k) {
                x->keys[i + 1] = x->keys[i];
                i--;
            }
            x->keys[i + 1] = k;
        } else {
            while (i >= 0 && x->keys[i] > k) i--;
            i++;
            if ((int)x->c[i]->keys.size() == 2 * T - 1) {
                splitChild(x, i, x->c[i]);
                if (x->keys[i] < k) i++;
            }
            insertNonFull(x->c[i], k);
        }
    }

    int findKey(Node* x, int k) {
        int idx = 0;
        while (idx < (int)x->keys.size() && x->keys[idx] < k) ++idx;
        return idx;
    }

    void remove(Node* x, int k) {
        int idx = findKey(x, k);
        if (idx < (int)x->keys.size() && x->keys[idx] == k) {
            if (x->leaf) {
                x->keys.erase(x->keys.begin() + idx);
            } else {
                removeFromNonLeaf(x, idx);
            }
        } else {
            if (x->leaf) return;
            bool flag = (idx == (int)x->keys.size());
            if ((int)x->c[idx]->keys.size() < T) {
                fill(x, idx);
            }
            if (flag && idx > (int)x->keys.size()) {
                remove(x->c[idx - 1], k);
            } else {
                remove(x->c[idx], k);
            }
        }
    }

    void removeFromNonLeaf(Node* x, int idx) {
        int k = x->keys[idx];
        if ((int)x->c[idx]->keys.size() >= T) {
            Node* cur = x->c[idx];
            while (!cur->leaf) cur = cur->c.back();
            int pred = cur->keys.back();
            x->keys[idx] = pred;
            remove(x->c[idx], pred);
        } else if ((int)x->c[idx + 1]->keys.size() >= T) {
            Node* cur = x->c[idx + 1];
            while (!cur->leaf) cur = cur->c[0];
            int succ = cur->keys[0];
            x->keys[idx] = succ;
            remove(x->c[idx + 1], succ);
        } else {
            merge(x, idx);
            remove(x->c[idx], k);
        }
    }

    void fill(Node* x, int idx) {
        if (idx != 0 && (int)x->c[idx - 1]->keys.size() >= T) {
            borrowFromPrev(x, idx);
        } else if (idx != (int)x->keys.size() && (int)x->c[idx + 1]->keys.size() >= T) {
            borrowFromNext(x, idx);
        } else {
            if (idx != (int)x->keys.size()) {
                merge(x, idx);
            } else {
                merge(x, idx - 1);
            }
        }
    }

    void borrowFromPrev(Node* x, int idx) {
        Node* child = x->c[idx];
        Node* sibling = x->c[idx - 1];
        child->keys.insert(child->keys.begin(), x->keys[idx - 1]);
        if (!child->leaf) {
            child->c.insert(child->c.begin(), sibling->c.back());
            sibling->c.pop_back();
        }
        x->keys[idx - 1] = sibling->keys.back();
        sibling->keys.pop_back();
    }

    void borrowFromNext(Node* x, int idx) {
        Node* child = x->c[idx];
        Node* sibling = x->c[idx + 1];
        child->keys.push_back(x->keys[idx]);
        if (!child->leaf) {
            child->c.push_back(sibling->c[0]);
            sibling->c.erase(sibling->c.begin());
        }
        x->keys[idx] = sibling->keys[0];
        sibling->keys.erase(sibling->keys.begin());
    }

    void merge(Node* x, int idx) {
        Node* child = x->c[idx];
        Node* sibling = x->c[idx + 1];
        child->keys.push_back(x->keys[idx]);
        for (int k : sibling->keys) {
            child->keys.push_back(k);
        }
        if (!child->leaf) {
            for (Node* ch : sibling->c) {
                child->c.push_back(ch);
            }
        }
        x->keys.erase(x->keys.begin() + idx);
        x->c.erase(x->c.begin() + idx + 1);
        delete sibling;
    }
};

}
